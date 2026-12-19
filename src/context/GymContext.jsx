import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { INITIAL_WORKOUTS, INITIAL_MEALS } from '../data/seedData';

const GymContext = createContext(null);

const todayISO = () => new Date().toISOString().slice(0, 10);

const addOneMonthLocal = (baseDate = new Date()) => {
  const year = baseDate.getFullYear();
  const month = baseDate.getMonth();
  const day = baseDate.getDate();

  const targetYear = month === 11 ? year + 1 : year;
  const targetMonth = (month + 1) % 12;
  const lastDayOfTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  const targetDay = Math.min(day, lastDayOfTargetMonth);

  return [
    targetYear,
    String(targetMonth + 1).padStart(2, '0'),
    String(targetDay).padStart(2, '0'),
  ].join('-');
};

export const TIER_OPTIONS = [
  {
    key: 'student',
    label: 'Student',
    fee: 1500,
    summary: 'Morning & off-peak hours, QR pass, all 30-day workouts & budget nutrition.',
  },
  {
    key: 'community',
    label: 'Community',
    fee: 2000,
    summary: 'All operating hours (incl. Evening 4–11 PM), QR pass & saved health history/trends.',
  },
  {
    key: 'family',
    label: 'Family',
    fee: 4500,
    summary: 'All hours, Ladies slot access, saved health history & up to 3 household passes at desk.',
  },
];

export function calculateAge(dob) {
  if (!dob || typeof dob !== 'string') return null;
  const parts = dob.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [y, m, d] = parts;
  const today = new Date();
  let age = today.getFullYear() - y;
  const monthDiff = today.getMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < d)) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? age : null;
}

const normalizeTier = (raw) => {
  const match = TIER_OPTIONS.find((t) => t.key === String(raw || '').toLowerCase());
  return match || null;
};

const mapProfile = (row) => {
  if (!row) return null;
  return {
    uuid: row.id,
    id: row.member_id,
    qrToken: row.qr_token,
    qrCodeId: row.qr_token || row.member_id || '',
    name: row.full_name,
    phone: row.phone || '',
    gender: row.gender || '',
    dob: row.dob || '',
    age: calculateAge(row.dob),
    tier: row.tier,
    requestedTier: row.requested_tier || '',
    monthlyFee: row.monthly_fee,
    feeStatus: row.fee_status,
    dueDate: row.due_date,
    streak: row.streak,
    totalVisits: row.total_visits,
    role: row.role,
    createdAt: row.created_at,
  };
};

const getMemberAccess = (profile) => {
  if (!profile) {
    return {
      status: 'pending',
      tier: 'student',
      isAdmin: false,
      isActive: false,
      isPending: true,
      isDue: false,
      isOverdue: false,
      canUseQr: false,
      canAccessEveningSlot: false,
      canAccessAllWorkouts: false,
      canSaveHealthHistory: false,
      canViewPeakAlerts: false,
    };
  }

  const isAdmin = profile.role === 'admin';
  const status = (profile.feeStatus || 'pending').toLowerCase();
  const tier = (profile.tier || 'student').toLowerCase();
  const isActive = isAdmin || status === 'paid' || status === 'due';
  const isCommunityOrFamily = tier === 'community' || tier === 'family';

  return {
    status,
    tier,
    isAdmin,
    isActive,
    isPending: !isAdmin && status === 'pending',
    isDue: !isAdmin && status === 'due',
    isOverdue: !isAdmin && status === 'overdue',
    canUseQr: isActive,
    canAccessEveningSlot: isAdmin || (isActive && isCommunityOrFamily),
    canAccessAllWorkouts: isActive,
    canSaveHealthHistory: isAdmin || (isActive && isCommunityOrFamily),
    canViewPeakAlerts: isAdmin || (isActive && isCommunityOrFamily),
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

  const fetchEquipment = useCallback(async () => {
    const { data, error } = await supabase
      .from('equipment')
      .select('*')
      .order('id', { ascending: true });
    if (!error && data) setEquipment(data);
  }, []);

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

  const access = getMemberAccess(profile);

  // --- Auth actions ---
  const signUp = async ({ email, password, fullName, phone, tier, gender, dob }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone: phone || '',
          tier: tier || 'Student',
          gender: gender || null,
          dob: dob || null,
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

  // --- Profile, Pass & Account Security actions ---
  const updateMemberProfile = async ({ fullName, phone, gender, dob }) => {
    if (!session?.user?.id) return { error: new Error('Not signed in.') };

    const trimmedName = String(fullName || '').trim();
    if (trimmedName.length < 2) {
      return { error: new Error('Name must be at least 2 characters.') };
    }

    const cleanDob = dob ? String(dob).trim() : null;
    if (cleanDob) {
      const computedAge = calculateAge(cleanDob);
      if (computedAge == null || computedAge < 13 || computedAge > 100) {
        return { error: new Error('Enter a valid date of birth (age 13–100).') };
      }
    }

    const cleanGender = gender || null;

    const { data, error } = await supabase
      .from('profiles')
      .update({
        full_name: trimmedName,
        phone: String(phone || '').trim(),
        gender: cleanGender,
        dob: cleanDob,
      })
      .eq('id', session.user.id)
      .select('*')
      .single();

    if (error) return { error };

    const mapped = mapProfile(data);
    setProfile(mapped);
    setMembers((prev) =>
      prev.map((m) => (m.uuid === mapped.uuid ? mapped : m))
    );
    return { ok: true, data: mapped };
  };

  const changeMemberPass = async (nextTierRaw) => {
    if (!session?.user?.id || !profile) return { error: new Error('Not signed in.') };

    if (nextTierRaw === null || nextTierRaw === '') {
      const { data, error } = await supabase
        .from('profiles')
        .update({ requested_tier: null })
        .eq('id', session.user.id)
        .select('*')
        .single();
      if (error) return { error };
      const mapped = mapProfile(data);
      setProfile(mapped);
      return { ok: true, mode: 'cancelled', data: mapped };
    }

    const tierInfo = normalizeTier(nextTierRaw);
    if (!tierInfo) return { error: new Error('Invalid membership pass selected.') };

    const isPending = (profile.feeStatus || 'pending').toLowerCase() === 'pending';

    if (isPending) {
      const { data, error } = await supabase
        .from('profiles')
        .update({ tier: tierInfo.label, requested_tier: null })
        .eq('id', session.user.id)
        .select('*')
        .single();
      if (error) return { error };
      const mapped = mapProfile(data);
      setProfile(mapped);
      return { ok: true, mode: 'updated', tier: tierInfo, data: mapped };
    }

    // Active / due / overdue members submit a request for admin confirmation
    if (tierInfo.key === String(profile.tier || '').toLowerCase()) {
      const { data, error } = await supabase
        .from('profiles')
        .update({ requested_tier: null })
        .eq('id', session.user.id)
        .select('*')
        .single();
      if (error) return { error };
      const mapped = mapProfile(data);
      setProfile(mapped);
      return { ok: true, mode: 'same', data: mapped };
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({ requested_tier: tierInfo.label })
      .eq('id', session.user.id)
      .select('*')
      .single();
    if (error) return { error };
    const mapped = mapProfile(data);
    setProfile(mapped);
    return { ok: true, mode: 'requested', tier: tierInfo, data: mapped };
  };

  const changePassword = async ({ currentPassword, newPassword, otpNonce }) => {
    const email = session?.user?.email;
    if (!email) return { error: new Error('Not signed in.') };

    if (!newPassword || newPassword.length < 8) {
      return { error: new Error('New password must be at least 8 characters.') };
    }

    if (otpNonce) {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
        nonce: String(otpNonce).trim(),
      });
      if (error) return { error };
      return { ok: true };
    }

    if (!currentPassword) {
      return { error: new Error('Enter your current password to confirm.') };
    }
    if (currentPassword === newPassword) {
      return { error: new Error('New password must be different from your current password.') };
    }

    // Verify current password before updating
    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email,
      password: currentPassword,
    });
    if (verifyError) {
      return { error: new Error('Current password is incorrect.') };
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (updateError?.code === 'reauthentication_needed') {
      const { error: reauthErr } = await supabase.auth.reauthenticate();
      if (reauthErr) return { error: reauthErr };
      return { needsReauthOtp: true };
    }

    if (updateError) return { error: updateError };
    return { ok: true };
  };

  const changeEmail = async ({ newEmail, currentPassword }) => {
    const currentEmail = session?.user?.email;
    if (!currentEmail) return { error: new Error('Not signed in.') };

    const trimmedEmail = String(newEmail || '').trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      return { error: new Error('Enter a valid email address.') };
    }
    if (trimmedEmail === currentEmail.toLowerCase()) {
      return { error: new Error('That is already your current login email.') };
    }
    if (!currentPassword) {
      return { error: new Error('Enter your current password to confirm.') };
    }

    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email: currentEmail,
      password: currentPassword,
    });
    if (verifyError) {
      return { error: new Error('Current password is incorrect.') };
    }

    const { error } = await supabase.auth.updateUser({ email: trimmedEmail });
    if (error) return { error };
    return { ok: true };
  };

  // --- Member actions ---
  const toggleExerciseDone = async (workoutId, exerciseId, allowTrial = false) => {
    if (!session?.user?.id) return;
    if (!access.canAccessAllWorkouts && !allowTrial) return;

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

  const completeWorkoutSession = async ({
    workoutId,
    workoutTitle,
    exerciseCount,
    allowTrial = false,
  }) => {
    if (!session?.user?.id || !profile?.id) {
      return { error: new Error('Not signed in') };
    }
    if (!access.canAccessAllWorkouts && !allowTrial) {
      return {
        error: new Error(
          'Activate your membership at the front desk to unlock Days 4–30 and Intermediate/Pro plans.'
        ),
      };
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
    if (!access.canSaveHealthHistory) {
      return {
        error: new Error(
          access.isPending
            ? 'Activate your membership at the front desk to save check-in history.'
            : access.isOverdue
            ? 'Renew your membership to save new check-ins. Past history stays readable.'
            : 'Saving check-in history & trend charts is included with Community (Rs. 2,000/mo) and Family (Rs. 4,500/mo) Passes.'
        ),
      };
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
    if (!target) {
      return { error: new Error('Member not found.') };
    }

    const status = (target.feeStatus || 'pending').toLowerCase();
    const tier = (target.tier || 'student').toLowerCase();

    if (status === 'pending') {
      return {
        error: new Error(
          `${target.name} (${target.id}) is pending activation. Collect Rs. ${Number(
            target.monthlyFee || 0
          ).toLocaleString()} and set status to Paid first.`
        ),
      };
    }

    if (status === 'overdue') {
      return {
        error: new Error(
          `${target.name} (${target.id}) has an overdue fee. Set status to Paid before checking in.`
        ),
      };
    }

    if (slot === 'Evening' && tier === 'student') {
      return {
        error: new Error(
          `${target.name} holds a Student Pass (Morning & off-peak hours). Evening (4 PM – 11 PM) requires a Community or Family Pass.`
        ),
      };
    }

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
    const normalizedStatus = String(feeStatus || '').trim().toLowerCase();
    const updates = { fee_status: normalizedStatus };

    let nextDueDate = null;
    if (normalizedStatus === 'paid') {
      nextDueDate = addOneMonthLocal(new Date());
      updates.due_date = nextDueDate;
    }

    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('member_id', memberId);

    if (error) {
      console.error('Fee update failed:', error.message);
      return { error };
    }

    await fetchUserData(session?.user?.id);
    return { ok: true, dueDate: nextDueDate };
  };

  const approveTierChange = async (memberId) => {
    const target = members.find((m) => m.id === memberId);
    const tierInfo = normalizeTier(target?.requestedTier);
    if (!target || !tierInfo) return { error: new Error('No pending pass request found.') };

    const { error } = await supabase
      .from('profiles')
      .update({
        tier: tierInfo.label,
        monthly_fee: tierInfo.fee,
        requested_tier: null,
      })
      .eq('member_id', memberId);

    if (error) return { error };
    await fetchUserData(session?.user?.id);
    return { ok: true };
  };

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
    userEmail: session?.user?.email || '',
    profile,
    activeMember: profile,
    access,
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
    updateMemberProfile,
    changeMemberPass,
    changePassword,
    changeEmail,
    toggleExerciseDone,
    resetWorkoutProgress,
    completeWorkoutSession,
    saveHealthCheckin,
    deleteHealthCheckin,
    toggleEquipmentStatus,
    checkInMember,
    updateFeeStatus,
    approveTierChange,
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
