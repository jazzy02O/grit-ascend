import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { INITIAL_WORKOUTS, INITIAL_MEALS } from '../data/seedData';
const GymContext = createContext(null);

const todayISO = () => new Date().toISOString().slice(0, 10);

const mapProfile = (row) => {
  if (!row) return null;
  return {
    uuid: row.id,
    id: row.member_id,
    qrToken: row.qr_token,
    qrCodeId: row.qr_token || row.member_id || '',
    name: row.full_name,
    phone: row.phone || '',
    tier: row.tier,
    monthlyFee: row.monthly_fee,
    feeStatus: row.fee_status,
    dueDate: row.due_date,
    streak: row.streak,
    totalVisits: row.total_visits,
    role: row.role,
    createdAt: row.created_at,
  };
};

export function GymProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [members, setMembers] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [checkIns, setCheckIns] = useState([]);
  const [completedKeys, setCompletedKeys] = useState([]);
  const [workoutSessions, setWorkoutSessions] = useState([]);
  const [healthCheckins, setHealthCheckins] = useState([]);

  // Fetch public equipment (works even when logged out)
  const fetchEquipment = useCallback(async () => {
    const { data, error } = await supabase
      .from('equipment')
      .select('*')
      .order('id', { ascending: true });
    if (!error && data) setEquipment(data);
  }, []);

  // Fetch only saved workout sessions (avoids overwriting checkboxes during real-time sync)
  const fetchWorkoutSessions = useCallback(async (userId, role) => {
    if (!userId) {
      setWorkoutSessions([]);
      return;
    }

    const base = supabase
      .from('workout_sessions')
      .select('*')
      .order('completed_at', { ascending: false });

    const { data, error } =
      role === 'admin'
        ? await base.limit(50)
        : await base.eq('user_id', userId).limit(30);

    if (!error && data) setWorkoutSessions(data);
  }, []);

  // Fetch only the signed-in member's saved health check-ins
  const fetchHealthCheckins = useCallback(async (userId) => {
    if (!userId) {
      setHealthCheckins([]);
      return;
    }

    const { data, error } = await supabase
      .from('health_checkins')
      .select('*')
      .eq('user_id', userId)
      .order('recorded_at', { ascending: false })
      .limit(50);

    if (error) {
      console.error('Error loading health check-ins:', error.message);
      return;
    }
    if (data) setHealthCheckins(data);
  }, []);

  // Fetch logged-in user's profile + workout progress + health check-ins + admin data if admin
  const fetchUserData = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null);
      setMembers([]);
      setCheckIns([]);
      setCompletedKeys([]);
      setWorkoutSessions([]);
      setHealthCheckins([]);
      return;
    }

    const { data: myProfile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (profileError) {
      console.error('Error loading profile:', profileError.message);
      return;
    }

    if (myProfile) {
      const mapped = mapProfile(myProfile);
      setProfile(mapped);

      if (mapped.role === 'admin') {
        const [
          { data: allProfiles },
          { data: allLogs },
          { data: allSessions },
        ] = await Promise.all([
          supabase
            .from('profiles')
            .select('*')
            .eq('role', 'member')
            .order('created_at', { ascending: false }),
          supabase
            .from('attendance_logs')
            .select('*')
            .order('checked_in_at', { ascending: false })
            .limit(50),
          supabase
            .from('workout_sessions')
            .select('*')
            .order('completed_at', { ascending: false })
            .limit(50),
        ]);
        if (allProfiles) setMembers(allProfiles.map(mapProfile));
        if (allLogs) setCheckIns(allLogs);
        if (allSessions) setWorkoutSessions(allSessions);
      } else {
        setMembers([mapped]);
        const [{ data: myLogs }, { data: mySessions }] = await Promise.all([
          supabase
            .from('attendance_logs')
            .select('*')
            .eq('member_id', mapped.id)
            .order('checked_in_at', { ascending: false })
            .limit(20),
          supabase
            .from('workout_sessions')
            .select('*')
            .eq('user_id', userId)
            .order('completed_at', { ascending: false })
            .limit(30),
        ]);
        if (myLogs) setCheckIns(myLogs);
        if (mySessions) setWorkoutSessions(mySessions);
      }
    }

    const [{ data: progressRows }, { data: healthRows, error: healthErr }] =
      await Promise.all([
        supabase
          .from('workout_progress')
          .select('workout_id, exercise_id')
          .eq('user_id', userId)
          .eq('completed_date', todayISO()),
        supabase
          .from('health_checkins')
          .select('*')
          .eq('user_id', userId)
          .order('recorded_at', { ascending: false })
          .limit(50),
      ]);

    if (progressRows) {
      setCompletedKeys(progressRows.map((r) => `${r.workout_id}:${r.exercise_id}`));
    }
    if (healthErr) {
      console.error('Error loading health check-ins:', healthErr.message);
    } else if (healthRows) {
      setHealthCheckins(healthRows);
    }
  }, []);

  // 1. Initialize auth session + listen for login/logout changes
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(async ({ data: { session: initialSession } }) => {
      if (!mounted) return;
      setSession(initialSession);
      await fetchEquipment();
      await fetchUserData(initialSession?.user?.id);
      if (mounted) setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      setSession(nextSession);
      await fetchUserData(nextSession?.user?.id);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchEquipment, fetchUserData]);

  // 2. Real-time sync across devices (equipment, attendance, profiles, workout_sessions, health_checkins)
  useEffect(() => {
    const channel = supabase
      .channel('grit-ascend-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'equipment' },
        () => fetchEquipment()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'attendance_logs' },
        () => fetchUserData(session?.user?.id)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => fetchUserData(session?.user?.id)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'workout_sessions' },
        () => fetchWorkoutSessions(session?.user?.id, profile?.role)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'health_checkins' },
        () => fetchHealthCheckins(session?.user?.id)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [
    session?.user?.id,
    profile?.role,
    fetchEquipment,
    fetchUserData,
    fetchWorkoutSessions,
    fetchHealthCheckins,
  ]);

  // --- Auth actions ---
  const signUp = async ({ email, password, fullName, phone, tier }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone: phone || '',
          tier: tier || 'Student',
        },
      },
    });
    if (error) return { error };
    if (data.session) setSession(data.session);
    if (data.user && data.session) {
      await fetchUserData(data.user.id);
    }
    return { data };
  };

  const signIn = async ({ email, password }) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) return { error };
    if (data.session) setSession(data.session);
    if (data.user) {
      await fetchUserData(data.user.id);
    }
    return { data };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setMembers([]);
    setCheckIns([]);
    setCompletedKeys([]);
    setWorkoutSessions([]);
    setHealthCheckins([]);
  };

  // --- Member actions ---
  const toggleExerciseDone = async (workoutId, exerciseId) => {
    if (!session?.user?.id) return;
    const key = `${workoutId}:${exerciseId}`;
    const alreadyDone = completedKeys.includes(key);

    setCompletedKeys((prev) =>
      alreadyDone ? prev.filter((k) => k !== key) : [...prev, key]
    );

    if (alreadyDone) {
      await supabase
        .from('workout_progress')
        .delete()
        .eq('user_id', session.user.id)
        .eq('workout_id', workoutId)
        .eq('exercise_id', exerciseId)
        .eq('completed_date', todayISO());
    } else {
      await supabase.from('workout_progress').insert({
        user_id: session.user.id,
        workout_id: workoutId,
        exercise_id: exerciseId,
        completed_date: todayISO(),
      });
    }
  };

  const resetWorkoutProgress = async (workoutId) => {
    if (!session?.user?.id) return { error: new Error('Not signed in') };

    const { error } = await supabase
      .from('workout_progress')
      .delete()
      .eq('user_id', session.user.id)
      .eq('workout_id', workoutId)
      .eq('completed_date', todayISO());

    if (error) {
      console.error('Error resetting workout progress:', error.message);
      return { error };
    }

    setCompletedKeys((prev) =>
      prev.filter((k) => !k.startsWith(`${workoutId}:`))
    );
    return { ok: true };
  };

  const completeWorkoutSession = async ({ workoutId, workoutTitle, exerciseCount }) => {
    if (!session?.user?.id || !profile?.id) {
      return { error: new Error('Not signed in') };
    }

    const { data, error } = await supabase
      .from('workout_sessions')
      .insert({
        user_id: session.user.id,
        member_id: profile.id,
        workout_id: workoutId,
        workout_title: workoutTitle,
        exercise_count: exerciseCount,
      })
      .select()
      .single();

    if (error) {
      console.error('Error saving workout session:', error.message);
      return { error };
    }

    if (data) {
      setWorkoutSessions((prev) =>
        prev.some((s) => s.id === data.id) ? prev : [data, ...prev]
      );
    }

    const resetRes = await resetWorkoutProgress(workoutId);
    if (resetRes?.error) {
      return { error: resetRes.error, sessionSaved: true, data };
    }

    return { ok: true, data };
  };

  const saveHealthCheckin = async ({
    goal,
    experience,
    daysPerWeek,
    age,
    sex,
    weightKg,
    heightCm,
    waistCm,
    bmi,
    whtr,
    targetCalories,
    proteinMinG,
    proteinMaxG,
  }) => {
    if (!session?.user?.id || !profile?.id) {
      return { error: new Error('Not signed in') };
    }

    const hasWaist = waistCm !== '' && waistCm != null && Number(waistCm) > 0;
    const hasWhtr = whtr !== '' && whtr != null && Number(whtr) > 0;

    const { data, error } = await supabase
      .from('health_checkins')
      .insert({
        user_id: session.user.id,
        member_id: profile.id,
        goal,
        experience,
        days_per_week: Number(daysPerWeek),
        age: Number(age),
        sex,
        weight_kg: Number(weightKg),
        height_cm: Number(heightCm),
        waist_cm: hasWaist ? Number(waistCm) : null,
        bmi: Number(bmi),
        whtr: hasWhtr ? Number(whtr) : null,
        target_calories: Math.round(Number(targetCalories)),
        protein_min_g: Math.round(Number(proteinMinG)),
        protein_max_g: Math.round(Number(proteinMaxG)),
      })
      .select()
      .single();

    if (error) {
      console.error('Error saving health check-in:', error.message);
      return { error };
    }

    if (data) {
      setHealthCheckins((prev) =>
        prev.some((row) => row.id === data.id) ? prev : [data, ...prev]
      );
    }
    return { ok: true, data };
  };

  const deleteHealthCheckin = async (checkinId) => {
    if (!session?.user?.id) return { error: new Error('Not signed in') };

    const { error } = await supabase
      .from('health_checkins')
      .delete()
      .eq('id', checkinId)
      .eq('user_id', session.user.id);

    if (error) {
      console.error('Error deleting health check-in:', error.message);
      return { error };
    }

    setHealthCheckins((prev) => prev.filter((row) => row.id !== checkinId));
    return { ok: true };
  };

  // --- Admin actions ---
  const toggleEquipmentStatus = async (eqId) => {
    const target = equipment.find((e) => e.id === eqId);
    if (!target) return;
    const nextStatus = target.status === 'working' ? 'maintenance' : 'working';

    const { error } = await supabase
      .from('equipment')
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq('id', eqId);

    if (!error) fetchEquipment();
  };

  const checkInMember = async (memberId, slot = 'Evening') => {
    const target = members.find((m) => m.id === memberId);
    if (!target) return;

    const { error: logErr } = await supabase.from('attendance_logs').insert({
      member_id: memberId,
      slot,
    });
    if (logErr) return { error: logErr };

    await supabase
      .from('profiles')
      .update({
        streak: target.streak + 1,
        total_visits: target.totalVisits + 1,
      })
      .eq('member_id', memberId);

    await fetchUserData(session?.user?.id);
    return { ok: true };
  };

  const updateFeeStatus = async (memberId, feeStatus) => {
    const { error } = await supabase
      .from('profiles')
      .update({ fee_status: feeStatus })
      .eq('member_id', memberId);
    if (error) {
      console.error('Fee update failed:', error.message);
      return;
    }
    await fetchUserData(session?.user?.id);
  };

  // Merge static workout templates with today's saved progress from Supabase
  const workouts = INITIAL_WORKOUTS.map((plan) => ({
    ...plan,
    exercises: plan.exercises.map((ex) => ({
      ...ex,
      completed: completedKeys.includes(`${plan.id}:${ex.id}`),
    })),
  }));

  const value = {
    meals: INITIAL_MEALS,
    session,
    profile,
    activeMember: profile,
    authLoading,
    isAuthenticated: Boolean(session && profile),
    isAdmin: profile?.role === 'admin',
    members,
    equipment,
    checkIns,
    attendanceLogs: checkIns,
    workouts,
    workoutSessions,
    completedKeys,
    healthCheckins,
    latestHealthCheckin: healthCheckins[0] || null,
    signUp,
    signIn,
    signOut,
    toggleExerciseDone,
    resetWorkoutProgress,
    completeWorkoutSession,
    saveHealthCheckin,
    deleteHealthCheckin,
    toggleEquipmentStatus,
    checkInMember,
    updateFeeStatus,
    toggleFeeStatus: updateFeeStatus,
    resetDemoData: () => fetchUserData(session?.user?.id),
  };

  return <GymContext.Provider value={value}>{children}</GymContext.Provider>;
}

export function useGym() {
  const ctx = useContext(GymContext);
  if (!ctx) throw new Error('useGym must be used within a GymProvider');
  return ctx;
}
