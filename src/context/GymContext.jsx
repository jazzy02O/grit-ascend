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

  // Fetch public equipment (works even when logged out)
  const fetchEquipment = useCallback(async () => {
    const { data, error } = await supabase
      .from('equipment')
      .select('*')
      .order('id', { ascending: true });
    if (!error && data) setEquipment(data);
  }, []);

  // Fetch logged-in user's profile + workout progress + admin data if admin
  const fetchUserData = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null);
      setMembers([]);
      setCheckIns([]);
      setCompletedKeys([]);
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
        const [{ data: allProfiles }, { data: allLogs }] = await Promise.all([
          supabase.from('profiles').select('*').eq('role', 'member').order('created_at', { ascending: false }),
          supabase
            .from('attendance_logs')
            .select('*')
            .order('checked_in_at', { ascending: false })
            .limit(50),
        ]);
        if (allProfiles) setMembers(allProfiles.map(mapProfile));
        if (allLogs) setCheckIns(allLogs);
      } else {
        setMembers([mapped]);
        const { data: myLogs } = await supabase
          .from('attendance_logs')
          .select('*')
          .eq('member_id', mapped.id)
          .order('checked_in_at', { ascending: false })
          .limit(20);
        if (myLogs) setCheckIns(myLogs);
      }
    }

    const { data: progressRows } = await supabase
      .from('workout_progress')
      .select('workout_id, exercise_id')
      .eq('user_id', userId)
      .eq('completed_date', todayISO());

    if (progressRows) {
      setCompletedKeys(progressRows.map((r) => `${r.workout_id}:${r.exercise_id}`));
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

  // 2. Real-time sync across devices (equipment, attendance, profiles)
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
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session?.user?.id, fetchEquipment, fetchUserData]);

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
  };

  // --- Member actions ---
  const toggleExerciseDone = async (workoutId, exerciseId) => {
    if (!session?.user?.id) return;
    const key = `${workoutId}:${exerciseId}`;
    const alreadyDone = completedKeys.includes(key);

    // Optimistic UI update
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
    if (!error) await fetchUserData(session?.user?.id);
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
    signUp,
    signIn,
    signOut,
    toggleExerciseDone,
    toggleEquipmentStatus,
    checkInMember,
    updateFeeStatus,
    resetDemoData: () => fetchUserData(session?.user?.id),
  };

  return <GymContext.Provider value={value}>{children}</GymContext.Provider>;
}

export function useGym() {
  const ctx = useContext(GymContext);
  if (!ctx) throw new Error('useGym must be used within a GymProvider');
  return ctx;
}
