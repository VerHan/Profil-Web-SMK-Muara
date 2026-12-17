/* ============================================================
   API Service Layer — Unified Backend Integration
   Semua operasi membaca dan menulis melalui endpoint /api/*
   dengan header Authorization Bearer dari memori JS.
   ============================================================ */

import {
  MOCK_SUBJECT_TEACHERS,
  MOCK_TEACHER_DUTIES,
  MOCK_DUTY_SCHEDULE,
  MOCK_STUDENT_ATTITUDE,
} from './mockData';
import { generateId } from '../utils/helpers';
import { getAuthHeaders, getAuthToken, setAuthToken, notifyAuthExpired } from './authToken';
import { setCachedAttendance, removeCachedAttendance, getJakartaToday } from './attendanceCache';
export { getCachedAttendance, setCachedAttendance, removeCachedAttendance, getJakartaToday } from './attendanceCache';

/* ============================================================
   SHARED FETCH HELPER (Bearer Token + JSON Parsing + 401 Handler)
   ============================================================ */
let activeSessionCheckPromise = null;

async function verifyOrRefreshSession() {
  if (activeSessionCheckPromise) return activeSessionCheckPromise;
  activeSessionCheckPromise = (async () => {
    try {
      const checkRes = await fetch('/api/auth/me', {
        credentials: 'include',
        cache: 'no-store',
        headers: getAuthHeaders({ 'X-Requested-With': 'XMLHttpRequest' }),
      });
      if (!checkRes.ok) {
        return { recovered: false, confirmedExpired: checkRes.status === 401 };
      }
      const payload = await checkRes.json().catch(() => null);
      if (payload?.success && payload.user) {
        if (payload.token) {
          setAuthToken(payload.token);
        }
        return { recovered: true, confirmedExpired: false };
      }
      return { recovered: false, confirmedExpired: payload?.authenticated === false };
    } catch {
      // Network hiccup: never kick the user out on temporary offline/network error
      return { recovered: false, confirmedExpired: false };
    } finally {
      activeSessionCheckPromise = null;
    }
  })();
  return activeSessionCheckPromise;
}

async function apiFetch(url, options = {}) {
  const { headers = {}, body, skipAuthExpiry = false, _retriedAfterRefresh = false, ...rest } = options;
  const tokenAtStart = getAuthToken();
  const finalHeaders = getAuthHeaders({
    'X-Requested-With': 'XMLHttpRequest',
    ...headers,
  });

  let finalBody = body;
  if (body !== undefined && typeof body !== 'string' && !(body instanceof FormData)) {
    finalHeaders['Content-Type'] = 'application/json';
    finalBody = JSON.stringify(body);
  }

  const isAuthEndpoint = typeof url === 'string' && url.startsWith('/api/auth/');
  const res = await fetch(url, {
    credentials: 'include',
    ...(isAuthEndpoint ? { cache: 'no-store' } : {}),
    ...rest,
    headers: finalHeaders,
    body: finalBody,
  });

  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = isJson ? await res.json().catch(() => null) : null;

  // Hanya akhiri sesi jika 401 terkonfirmasi oleh /api/auth/me dan bukan race condition login baru
  if (res.status === 401 && !skipAuthExpiry) {
    const currentToken = getAuthToken();
    const isStalePreLoginRequest = !tokenAtStart && Boolean(currentToken);
    const tokenChangedSinceStart = Boolean(currentToken && tokenAtStart && tokenAtStart !== currentToken);

    if (!isStalePreLoginRequest && !tokenChangedSinceStart) {
      if (!_retriedAfterRefresh) {
        const recovery = await verifyOrRefreshSession();
        if (recovery.recovered) {
          return apiFetch(url, { ...options, _retriedAfterRefresh: true });
        }
        if (recovery.confirmedExpired) {
          const latestToken = getAuthToken();
          if (!latestToken || latestToken === tokenAtStart) {
            notifyAuthExpired();
          }
        }
      } else {
        notifyAuthExpired();
      }
    }
  }

  return { ok: res.ok, status: res.status, data };
}

function formatMutationResponse(res, fallbackError = 'Permintaan gagal diproses.') {
  if (res.ok && res.data && res.data.success !== false) {
    return res.data;
  }
  return {
    success: false,
    status: res.status,
    conflict: Boolean(res.data?.conflict || res.status === 409),
    conflicts: res.data?.conflicts || [],
    error: res.data?.error || res.data?.message || (res.status === 401 ? 'Sesi habis. Silakan login ulang.' : res.status === 403 ? 'Anda tidak memiliki izin untuk aksi ini.' : fallbackError),
  };
}

/* State lokal ringan untuk modul legacy yang belum punya tabel khusus */
let subjectTeachersList = [...MOCK_SUBJECT_TEACHERS];
let teacherDutiesList = [...MOCK_TEACHER_DUTIES];
let dutyScheduleList = [...MOCK_DUTY_SCHEDULE];
let studentAttitudeList = MOCK_STUDENT_ATTITUDE ? [...MOCK_STUDENT_ATTITUDE] : [];

/* ============================================================
   AUTH & MANAJEMEN AKUN USER
   ============================================================ */
export async function loginUser(username, password, rememberMe = true) {
  try {
    const res = await apiFetch('/api/auth/login', {
      method: 'POST',
      skipAuthExpiry: true,
      body: { username: (username || '').trim(), password, rememberMe: rememberMe !== false },
    });
    if (res.ok && res.data?.success && res.data.user) {
      return {
        success: true,
        token: res.data.token,
        user: res.data.user,
      };
    }
    return {
      success: false,
      error: res.data?.error || res.data?.message || 'Username atau password salah.',
    };
  } catch {
    return { success: false, error: 'Gagal menghubungi server autentikasi.' };
  }
}

export async function logoutUser() {
  try {
    await apiFetch('/api/auth/logout', {
      method: 'POST',
      skipAuthExpiry: true,
    });
  } catch {
    /* Abaikan error jaringan saat logout lokal */
  }
}

export async function getCurrentUser() {
  try {
    const res = await apiFetch('/api/auth/me', { skipAuthExpiry: true });
    if (res.ok && res.data?.success) return res.data;
    return { success: false };
  } catch {
    return { success: false };
  }
}

export async function changeMyPassword(currentPassword, newPassword) {
  try {
    const res = await apiFetch('/api/auth/change-password', {
      method: 'POST',
      body: { currentPassword, newPassword },
    });
    if (res.ok && res.data?.success) {
      if (res.data.token) {
        setAuthToken(res.data.token);
      }
      return res.data;
    }
    return formatMutationResponse(res, 'Gagal memperbarui password.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function getUsers() {
  try {
    const res = await apiFetch('/api/users');
    if (res.ok && Array.isArray(res.data)) return res.data;
  } catch (e) {
    console.error('Failed to get users:', e);
  }
  return [];
}

export async function addUser(data) {
  try {
    const res = await apiFetch('/api/users', { method: 'POST', body: data });
    return formatMutationResponse(res, 'Gagal menambahkan akun.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function updateUser(id, data) {
  try {
    const res = await apiFetch(`/api/users/${encodeURIComponent(id)}`, { method: 'PUT', body: data });
    return formatMutationResponse(res, 'Gagal memperbarui akun.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function deleteUser(id) {
  try {
    const res = await apiFetch(`/api/users/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return formatMutationResponse(res, 'Gagal menghapus akun.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function revokeUserSessions(id) {
  try {
    const res = await apiFetch(`/api/users/${encodeURIComponent(id)}/revoke-sessions`, { method: 'POST' });
    return formatMutationResponse(res, 'Gagal memutus sesi aktif akun.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

/* ============================================================
   TAHUN AJAR
   ============================================================ */
export async function getAcademicYears() {
  try {
    const res = await apiFetch('/api/tahun-ajar');
    if (res.ok && Array.isArray(res.data)) {
      return res.data.map(d => ({
        ...d,
        startDate: typeof d.startDate === 'string' ? d.startDate.split('T')[0] : d.startDate,
        endDate: typeof d.endDate === 'string' ? d.endDate.split('T')[0] : d.endDate,
      }));
    }
  } catch (e) {
    console.error('Failed to get academic years:', e);
  }
  return [];
}

export async function addAcademicYear(data) {
  try {
    const res = await apiFetch('/api/tahun-ajar', { method: 'POST', body: data });
    return formatMutationResponse(res, 'Gagal menambahkan tahun ajar.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function updateAcademicYear(id, data) {
  try {
    const res = await apiFetch(`/api/tahun-ajar/${encodeURIComponent(id)}`, { method: 'PUT', body: data });
    return formatMutationResponse(res, 'Gagal memperbarui tahun ajar.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function deleteAcademicYear(id) {
  try {
    const res = await apiFetch(`/api/tahun-ajar/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return formatMutationResponse(res, 'Gagal menghapus tahun ajar.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function setActiveAcademicYear(id) {
  try {
    const res = await apiFetch(`/api/tahun-ajar/${encodeURIComponent(id)}/activate`, { method: 'PUT' });
    return formatMutationResponse(res, 'Gagal mengaktifkan tahun ajar.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function getRolloverPreview({ sourceYearId, targetYearId, mode = 'promote' } = {}) {
  try {
    const params = new URLSearchParams();
    if (sourceYearId) params.set('sourceYearId', sourceYearId);
    if (targetYearId) params.set('targetYearId', targetYearId);
    if (mode) params.set('mode', mode);
    const res = await apiFetch(`/api/tahun-ajar/rollover-preview?${params.toString()}`);
    if (res.ok && res.data?.success) return res.data;
    return { success: false, error: res.data?.error || 'Gagal memuat pratinjau kenaikan kelas.' };
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function executeAcademicRollover(payload) {
  try {
    const res = await apiFetch('/api/tahun-ajar/rollover', { method: 'POST', body: payload });
    return formatMutationResponse(res, 'Gagal menjalankan proses tutup semester / kenaikan kelas.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

/* ============================================================
   MATA PELAJARAN & KELOMPOK
   ============================================================ */
export async function getSubjects() {
  try {
    const res = await apiFetch('/api/mapel');
    if (res.ok && Array.isArray(res.data)) return res.data;
  } catch (e) {
    console.error('Failed to get subjects:', e);
  }
  return [];
}

export async function addSubject(data) {
  try {
    const res = await apiFetch('/api/mapel', { method: 'POST', body: data });
    return formatMutationResponse(res, 'Gagal menambahkan mata pelajaran.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function updateSubject(id, data) {
  try {
    const res = await apiFetch(`/api/mapel/${encodeURIComponent(id)}`, { method: 'PUT', body: data });
    return formatMutationResponse(res, 'Gagal memperbarui mata pelajaran.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function deleteSubject(id) {
  try {
    const res = await apiFetch(`/api/mapel/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return formatMutationResponse(res, 'Gagal menghapus mata pelajaran.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function getSubjectGroups() {
  try {
    const res = await apiFetch('/api/mapel/kelompok');
    if (res.ok && Array.isArray(res.data)) return res.data;
  } catch (e) {
    console.error('Failed to get subject groups:', e);
  }
  return [];
}

export async function addSubjectGroup(name) {
  try {
    const res = await apiFetch('/api/mapel/kelompok', { method: 'POST', body: { name } });
    return formatMutationResponse(res, 'Gagal menambahkan kelompok mapel.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function updateSubjectGroup(oldName, newName) {
  try {
    const res = await apiFetch(`/api/mapel/kelompok/${encodeURIComponent(oldName)}`, {
      method: 'PUT',
      body: { newName },
    });
    return formatMutationResponse(res, 'Gagal memperbarui kelompok mapel.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function deleteSubjectGroup(name) {
  try {
    const res = await apiFetch(`/api/mapel/kelompok/${encodeURIComponent(name)}`, { method: 'DELETE' });
    return formatMutationResponse(res, 'Gagal menghapus kelompok mapel.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

/* ============================================================
   MAPPING GURU ↔ MAPEL, TUGAS GURU & PIKET (Legacy Helper)
   ============================================================ */
export async function getSubjectTeachers() {
  const [teachers, subjects] = await Promise.all([getTeachers(), getSubjects()]);
  return subjectTeachersList.map(st => {
    const guru = teachers.find(g => g.id === st.guruId);
    const mapel = subjects.find(m => m.id === st.mapelId);
    return { ...st, guruName: guru?.name || '-', mapelName: mapel?.nama || '-' };
  });
}

export async function addSubjectTeacher(guruId, mapelId) {
  const exists = subjectTeachersList.find(st => st.guruId === guruId && st.mapelId === mapelId);
  if (exists) return { success: false, error: 'Guru sudah mengampu mapel ini.' };
  const newST = { id: generateId(), guruId, mapelId };
  subjectTeachersList.push(newST);
  return { success: true, message: 'Mapel berhasil ditambahkan ke guru.' };
}

export async function removeSubjectTeacher(id) {
  subjectTeachersList = subjectTeachersList.filter(st => st.id !== id);
  return { success: true, message: 'Mapel berhasil dihapus dari guru.' };
}

export async function getTeacherDuties(guruIdFilter) {
  const [teachers, classes] = await Promise.all([getTeachers(), getClasses()]);
  let data = [...teacherDutiesList];
  if (guruIdFilter) data = data.filter(d => d.guruId === guruIdFilter);
  return data.map(d => {
    const guru = teachers.find(g => g.id === d.guruId);
    const kelas = classes.find(c => c.id === d.kelasId);
    return { ...d, guruName: guru?.name || '-', kelasName: kelas?.name || '-' };
  });
}

export async function addTeacherDuty(data) {
  const newDuty = { id: generateId(), ...data };
  teacherDutiesList.push(newDuty);
  return { success: true, data: newDuty, message: 'Tugas guru berhasil ditambahkan.' };
}

export async function deleteTeacherDuty(id) {
  teacherDutiesList = teacherDutiesList.filter(d => d.id !== id);
  return { success: true, message: 'Tugas guru berhasil dihapus.' };
}

export async function getDutySchedule(hariFilter) {
  let data = [...dutyScheduleList];
  if (hariFilter) data = data.filter(d => d.hari === hariFilter);
  return data;
}

export async function addDutySchedule(data) {
  const teachers = await getTeachers();
  const guru = teachers.find(g => g.id === data.guruId);
  const newItem = { id: generateId(), ...data, guruName: guru?.name || '-' };
  dutyScheduleList.push(newItem);
  return { success: true, data: newItem, message: 'Jadwal piket berhasil ditambahkan.' };
}

export async function deleteDutySchedule(id) {
  dutyScheduleList = dutyScheduleList.filter(d => d.id !== id);
  return { success: true, message: 'Jadwal piket berhasil dihapus.' };
}

/* ============================================================
   STUDENTS (CRUD Master Data Siswa)
   ============================================================ */
export async function getStudents(classFilter, options = {}) {
  try {
    const params = new URLSearchParams();
    if (classFilter && classFilter !== 'Semua') params.append('kelas', classFilter);
    if (options.status) params.append('status', options.status);
    if (options.includeInactive) params.append('includeInactive', 'true');
    if (options.tahunAjarId) params.append('tahunAjarId', options.tahunAjarId);
    if (options.grade && options.grade !== 'Semua') params.append('grade', options.grade);
    if (options.search) params.append('search', options.search);
    const qs = params.toString();
    const url = `/api/siswa${qs ? `?${qs}` : ''}`;
    const res = await apiFetch(url);
    if (res.ok && Array.isArray(res.data)) return res.data;
  } catch (e) {
    console.error('Failed to get students:', e);
  }
  return [];
}

export async function getStudentsPaginated({
  page = 1,
  limit = 25,
  kelas,
  grade,
  status = 'aktif',
  search = '',
  tahunAjarId,
} = {}) {
  try {
    const params = new URLSearchParams();
    params.set('paginated', 'true');
    params.set('page', String(page));
    params.set('limit', String(limit));
    if (kelas && kelas !== 'Semua') params.set('kelas', kelas);
    if (grade && grade !== 'Semua') params.set('grade', grade);
    if (status) params.set('status', status);
    if (search && search.trim()) params.set('search', search.trim());
    if (tahunAjarId) params.set('tahunAjarId', tahunAjarId);
    const res = await apiFetch(`/api/siswa?${params.toString()}`);
    if (res.ok && res.data?.success) return res.data;
  } catch (e) {
    console.error('Failed to get paginated students:', e);
  }
  return {
    success: false,
    items: [],
    pagination: { page: 1, limit, total: 0, totalPages: 1, hasNext: false, hasPrev: false },
    counts: { aktif: 0, lulus: 0, pindah: 0, nonaktif: 0, total: 0 },
  };
}

export async function getStudentAttendanceDetail(studentId, month) {
  try {
    const params = new URLSearchParams();
    if (month && month !== 'all') params.append('month', month);
    const qs = params.toString();
    const res = await apiFetch(`/api/siswa/${encodeURIComponent(studentId)}/absensi${qs ? `?${qs}` : ''}`);
    if (res.ok && res.data?.success) return res.data;
  } catch (e) {
    console.error('Failed to get student attendance detail:', e);
  }
  return null;
}

export async function addStudent(studentData) {
  try {
    const res = await apiFetch('/api/siswa', { method: 'POST', body: studentData });
    return formatMutationResponse(res, 'Gagal menambahkan siswa.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function importStudents(dataArray) {
  try {
    const res = await apiFetch('/api/siswa/import', { method: 'POST', body: { data: dataArray } });
    return formatMutationResponse(res, 'Gagal mengimpor data siswa.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function updateStudent(id, studentData) {
  try {
    const res = await apiFetch(`/api/siswa/${encodeURIComponent(id)}`, { method: 'PUT', body: studentData });
    return formatMutationResponse(res, 'Gagal memperbarui data siswa.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function deleteStudent(id) {
  try {
    const res = await apiFetch(`/api/siswa/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return formatMutationResponse(res, 'Gagal menghapus siswa.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

/* ============================================================
   TEACHERS (CRUD)
   ============================================================ */
export async function getTeachers() {
  try {
    const res = await apiFetch('/api/guru');
    if (res.ok && Array.isArray(res.data)) return res.data;
  } catch (e) {
    console.error('Failed to get teachers:', e);
  }
  return [];
}

export async function addTeacher(data) {
  try {
    const res = await apiFetch('/api/guru', { method: 'POST', body: data });
    return formatMutationResponse(res, 'Gagal menambahkan guru.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function updateTeacher(id, data) {
  try {
    const res = await apiFetch(`/api/guru/${encodeURIComponent(id)}`, { method: 'PUT', body: data });
    return formatMutationResponse(res, 'Gagal memperbarui data guru.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function deleteTeacher(id) {
  try {
    const res = await apiFetch(`/api/guru/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return formatMutationResponse(res, 'Gagal menghapus guru.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

/* ============================================================
   ABSENSI GURU (GPS GEOFENCING & MANUAL ADMIN)
   ============================================================ */
export async function getTeacherAttendance(dateFilter, teacherName, teacherId) {
  try {
    const params = new URLSearchParams();
    if (dateFilter) params.append('date', dateFilter);
    if (teacherName) params.append('teacherName', teacherName);
    if (teacherId) params.append('teacherId', teacherId);
    const qs = params.toString();
    const res = await apiFetch(`/api/guru/absen${qs ? `?${qs}` : ''}`);
    if (res.ok && Array.isArray(res.data)) {
      if (teacherName) {
        const targetDate = dateFilter || getJakartaToday();
        const found = res.data.find(
          r => (r.teacherName === teacherName || r.guruName === teacherName) && (r.date === targetDate || r.tanggal === targetDate)
        );
        if (found) setCachedAttendance(teacherName, targetDate, found);
      }
      return res.data;
    }
  } catch (e) {
    console.error('Failed to get teacher attendance:', e);
  }
  return [];
}

export async function getTeacherMonthlyAttendance(monthYYYYMM, teacherName, teacherId) {
  try {
    const params = new URLSearchParams();
    if (monthYYYYMM) params.append('month', monthYYYYMM);
    if (teacherName) params.append('teacherName', teacherName);
    if (teacherId) params.append('teacherId', teacherId);
    const qs = params.toString();
    const res = await apiFetch(`/api/guru/absen${qs ? `?${qs}` : ''}`);
    if (res.ok && Array.isArray(res.data)) {
      return res.data;
    }
  } catch (e) {
    console.error('Failed to get monthly teacher attendance:', e);
  }
  return [];
}

export async function getGeofenceSettings() {
  try {
    const res = await apiFetch('/api/settings/geofence', { skipAuthExpiry: true, cache: 'no-store' });
    if (res.ok && res.data?.success && res.data.data) {
      return { success: true, data: res.data.data };
    }
    return { success: false };
  } catch {
    return { success: false };
  }
}

export async function updateGeofenceSettings(geofence) {
  try {
    const res = await apiFetch('/api/settings/geofence', {
      method: 'PUT',
      body: geofence,
    });
    return formatMutationResponse(res, 'Gagal menyimpan pengaturan geofence.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function submitTeacherAttendance({ teacherName, teacherId, type, coords }) {
  try {
    const rawAccuracy = coords?.accuracy !== undefined ? Number(coords.accuracy) : undefined;
    const normalizedCoords = coords
      ? {
          latitude: coords.latitude ?? coords.lat,
          longitude: coords.longitude ?? coords.lng,
          ...(Number.isFinite(rawAccuracy) && rawAccuracy > 0 ? { accuracy: Math.round(rawAccuracy) } : {}),
        }
      : null;
    let res = await apiFetch('/api/teacher-attendance/gps', {
      method: 'POST',
      body: { teacherName, teacherId, type, coords: normalizedCoords },
    });
    if (res.status === 404) {
      res = await apiFetch('/api/guru/absen', {
        method: 'POST',
        body: { teacherName, teacherId, type, coords: normalizedCoords },
      });
    }
    if (res.ok && res.data) {
      if (!res.data.success) {
        return {
          success: false,
          error: res.data.message || res.data.error,
          record: res.data.record,
          geofence: res.data.geofence,
        };
      }
      if (res.data.record) {
        setCachedAttendance(teacherName || res.data.record.teacherName, res.data.record.date || getJakartaToday(), res.data.record);
      }
      return { success: true, message: res.data.message, record: res.data.record };
    }
    const formatted = formatMutationResponse(res, 'Gagal mengirim absensi guru.');
    return {
      ...formatted,
      geofence: res.data?.geofence,
      distanceMeters: res.data?.distanceMeters,
      radiusMeters: res.data?.radiusMeters,
      accuracyBufferMeters: res.data?.accuracyBufferMeters,
    };
  } catch {
    return {
      success: false,
      networkError: true,
      error: 'Gagal terhubung ke server. Presensi belum tersimpan — periksa koneksi lalu coba lagi.',
    };
  }
}

export async function getTeacherAttendanceRecap(dateFilter) {
  try {
    const url = dateFilter ? `/api/guru/absen?date=${encodeURIComponent(dateFilter)}` : '/api/guru/absen';
    const res = await apiFetch(url);
    if (res.ok && Array.isArray(res.data)) return res.data;
  } catch (e) {
    console.error('Failed to get teacher attendance recap:', e);
  }
  return [];
}

export async function submitManualTeacherAttendance(data) {
  try {
    const res = await apiFetch('/api/guru/absen/manual', { method: 'POST', body: data });
    return formatMutationResponse(res, 'Gagal mencatat absensi guru.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

/* ============================================================
   CLASSES & JURUSAN
   ============================================================ */
export async function getClasses() {
  try {
    const res = await apiFetch('/api/kelas');
    if (res.ok && Array.isArray(res.data)) return res.data;
  } catch (e) {
    console.error('Failed to get classes:', e);
  }
  return [];
}

export async function addClass(data) {
  try {
    const res = await apiFetch('/api/kelas', { method: 'POST', body: data });
    return formatMutationResponse(res, 'Gagal menambahkan kelas.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function updateClass(id, data) {
  try {
    const res = await apiFetch(`/api/kelas/${encodeURIComponent(id)}`, { method: 'PUT', body: data });
    return formatMutationResponse(res, 'Gagal memperbarui kelas.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function deleteClass(id) {
  try {
    const res = await apiFetch(`/api/kelas/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return formatMutationResponse(res, 'Gagal menghapus kelas.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function getMajors() {
  try {
    const res = await apiFetch('/api/jurusan');
    if (res.ok && Array.isArray(res.data)) return res.data;
  } catch (e) {
    console.error('Failed to get majors:', e);
  }
  return [];
}

export async function addMajor(data) {
  try {
    const res = await apiFetch('/api/jurusan', { method: 'POST', body: data });
    return formatMutationResponse(res, 'Gagal menambahkan jurusan.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function updateMajor(id, data) {
  try {
    const res = await apiFetch(`/api/jurusan/${encodeURIComponent(id)}`, { method: 'PUT', body: data });
    return formatMutationResponse(res, 'Gagal memperbarui jurusan.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function deleteMajor(id) {
  try {
    const res = await apiFetch(`/api/jurusan/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return formatMutationResponse(res, 'Gagal menghapus jurusan.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

/* ============================================================
   JADWAL PELAJARAN, MASTER SESI & KALENDER AKADEMIK
   ============================================================ */
export async function getSchedule(dayFilter, classFilter, teacherIdFilter) {
  try {
    const params = new URLSearchParams();
    if (dayFilter) params.set('day', dayFilter);
    if (classFilter) params.set('kelas', classFilter);
    if (teacherIdFilter) params.set('teacherId', teacherIdFilter);
    const qs = params.toString();
    const res = await apiFetch(`/api/jadwal${qs ? `?${qs}` : ''}`);
    if (res.ok && Array.isArray(res.data)) return res.data;
  } catch (e) {
    console.error('Failed to get schedule:', e);
  }
  return [];
}

export async function addSchedule(data) {
  try {
    const res = await apiFetch('/api/jadwal', { method: 'POST', body: data });
    return formatMutationResponse(res, 'Gagal menambahkan jadwal.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function deleteSchedule(id) {
  try {
    const res = await apiFetch(`/api/jadwal/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return formatMutationResponse(res, 'Gagal menghapus jadwal.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function saveScheduleMatrix(day, records) {
  try {
    const res = await apiFetch('/api/jadwal/matrix', { method: 'POST', body: { day, records } });
    return formatMutationResponse(res, 'Gagal menyimpan matriks jadwal.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function getMasterTimeSlots() {
  try {
    const res = await apiFetch('/api/master-sesi');
    if (res.ok && Array.isArray(res.data)) return res.data;
  } catch (e) {
    console.error('Failed to get master time slots:', e);
  }
  return [];
}

export async function updateMasterTimeSlot(slots) {
  try {
    const res = await apiFetch('/api/master-sesi', { method: 'PUT', body: { slots } });
    return formatMutationResponse(res, 'Gagal menyimpan Master Sesi Waktu.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function getAcademicCalendar() {
  try {
    const res = await apiFetch('/api/kalender');
    if (res.ok && Array.isArray(res.data)) return res.data;
  } catch (e) {
    console.error('Failed to get academic calendar:', e);
  }
  return [];
}

export async function getAcademicCalendarByDate(dateStr) {
  try {
    const res = await apiFetch(`/api/kalender?date=${encodeURIComponent(dateStr)}`);
    if (res.ok && Array.isArray(res.data)) {
      return res.data[0] || null;
    }
  } catch (e) {
    console.error('Failed to get calendar by date:', e);
  }
  return null;
}

export async function addAcademicCalendarEvent(data) {
  try {
    const res = await apiFetch('/api/kalender', { method: 'POST', body: data });
    return formatMutationResponse(res, 'Gagal menambahkan agenda kalender.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function deleteAcademicCalendarEvent(id) {
  try {
    const res = await apiFetch(`/api/kalender/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return formatMutationResponse(res, 'Gagal menghapus agenda kalender.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

/* ============================================================
   ABSENSI SISWA (Piket Pagi/Sore, Mapel, Monitoring CCTV)
   ============================================================ */
export async function getAttendance(classFilter, dateFilter, monthFilter, options = {}) {
  try {
    const params = new URLSearchParams();
    if (classFilter && classFilter !== 'Semua') params.set('kelas', classFilter);
    if (dateFilter) params.set('date', dateFilter);
    if (monthFilter && monthFilter !== 'all') params.set('month', monthFilter);
    if (options.tahunAjarId) params.set('tahunAjarId', options.tahunAjarId);
    const qs = params.toString();
    const res = await apiFetch(`/api/absensi${qs ? `?${qs}` : ''}`);
    if (res.ok && Array.isArray(res.data)) return res.data;
  } catch (e) {
    console.error('Failed to get attendance:', e);
  }
  return [];
}

export async function getAttendanceSummary({
  tahunAjarId,
  kelas,
  month = 'all',
  sesi = 'pagi',
  search = '',
  page = 1,
  limit = 25,
} = {}) {
  try {
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', String(limit));
    params.set('sesi', sesi);
    if (tahunAjarId) params.set('tahunAjarId', tahunAjarId);
    if (kelas && kelas !== 'Semua') params.set('kelas', kelas);
    if (month && month !== 'all') params.set('month', month);
    if (search && search.trim()) params.set('search', search.trim());
    const res = await apiFetch(`/api/absensi/summary?${params.toString()}`);
    if (res.ok && res.data?.success) return res.data;
  } catch (e) {
    console.error('Failed to get attendance summary:', e);
  }
  return {
    success: false,
    totals: { hadir: 0, izin: 0, sakit: 0, alpha: 0, bolos: 0, totalRecords: 0, attendanceRate: 0 },
    monthlyTrend: [],
    items: [],
    pagination: { page: 1, limit, total: 0, totalPages: 1, hasNext: false, hasPrev: false },
  };
}

export async function saveAttendance(records, options = {}) {
  try {
    const body = { records };
    if (options.session) body.session = options.session;
    if (options.force) body.force = true;
    const res = await apiFetch('/api/absensi', { method: 'POST', body });
    return formatMutationResponse(res, 'Gagal menyimpan absensi piket.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function getGuardianOverview(month) {
  try {
    const params = new URLSearchParams();
    if (month && month !== 'all') params.set('month', month);
    const qs = params.toString();
    const res = await apiFetch(`/api/guardian/overview${qs ? `?${qs}` : ''}`);
    if (res.ok && res.data?.success) return res.data;
    return { success: false, error: res.data?.error || 'Gagal memuat data kehadiran anak.' };
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function getHomeroomMonitoring(kelas, month) {
  try {
    const params = new URLSearchParams();
    if (kelas) params.set('kelas', kelas);
    if (month && month !== 'all') params.set('month', month);
    const qs = params.toString();
    const res = await apiFetch(`/api/monitoring/homeroom${qs ? `?${qs}` : ''}`);
    if (res.ok && res.data?.success) return res.data;
    return { success: false, error: res.data?.error || 'Gagal memuat monitoring kelas.', classes: [], students: [] };
  } catch {
    return { success: false, error: 'Gagal menghubungi server.', classes: [], students: [] };
  }
}

export async function getSubjectAttendance(classFilter, dateFilter, subjectFilter, monthFilter, options = {}) {
  try {
    const params = new URLSearchParams();
    if (classFilter && classFilter !== 'Semua') params.set('kelas', classFilter);
    if (dateFilter) params.set('date', dateFilter);
    if (subjectFilter && subjectFilter !== 'Semua') params.set('mapel', subjectFilter);
    if (monthFilter && monthFilter !== 'all') params.set('month', monthFilter);
    if (options.tahunAjarId) params.set('tahunAjarId', options.tahunAjarId);
    const qs = params.toString();
    const res = await apiFetch(`/api/absensi-mapel${qs ? `?${qs}` : ''}`);
    if (res.ok && Array.isArray(res.data)) return res.data;
  } catch (e) {
    console.error('Failed to get subject attendance:', e);
  }
  return [];
}

export async function saveSubjectAttendance(records) {
  try {
    const res = await apiFetch('/api/absensi-mapel', { method: 'POST', body: { records } });
    return formatMutationResponse(res, 'Gagal menyimpan absensi mapel.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function getSubjectAttendanceRekap(kelasOrParams, month, mapelId) {
  try {
    const params = new URLSearchParams();
    if (kelasOrParams && typeof kelasOrParams === 'object') {
      const { kelas, month: m, mapel, tahunAjarId, search, page, limit } = kelasOrParams;
      if (kelas && kelas !== 'Semua') params.set('kelas', kelas);
      if (m && m !== 'all') params.set('month', m);
      if (mapel && mapel !== 'Semua' && mapel !== 'semua') params.set('mapel', mapel);
      if (tahunAjarId) params.set('tahunAjarId', tahunAjarId);
      if (search && search.trim()) params.set('search', search.trim());
      if (page) {
        params.set('paginated', 'true');
        params.set('page', String(page));
      }
      if (limit) params.set('limit', String(limit));
    } else {
      if (kelasOrParams) params.set('kelas', kelasOrParams);
      if (month) params.set('month', month);
      if (mapelId) params.set('mapel', mapelId);
    }
    const res = await apiFetch(`/api/absensi-mapel/rekap?${params.toString()}`);
    if (res.ok && res.data) return res.data;
  } catch (e) {
    console.error('Failed to get subject attendance rekap:', e);
  }
  return {
    success: false,
    error: 'Gagal menghubungi server.',
    rekap: [],
    totals: { hadir: 0, izin: 0, sakit: 0, alpha: 0, totalRecords: 0, attendanceRate: 0 },
    pagination: { page: 1, limit: 25, total: 0, totalPages: 1, hasNext: false, hasPrev: false },
  };
}

export async function getMonitoringClasses({ day, jamKe, date } = {}) {
  try {
    const params = new URLSearchParams();
    if (day) params.set('day', day);
    if (jamKe) params.set('jamKe', String(jamKe));
    if (date) params.set('date', date);
    const qs = params.toString();
    const res = await apiFetch(`/api/monitoring/kelas${qs ? `?${qs}` : ''}`);
    if (res.ok && res.data) return res.data;
  } catch (e) {
    console.error('Failed to get monitoring classes:', e);
  }
  return { date: date || getJakartaToday(), day: day || 'Senin', jamKe: Number(jamKe) || 1, items: [] };
}

export async function getPrayerAttendance(classFilter, dateStr) {
  try {
    const params = new URLSearchParams();
    if (classFilter && classFilter !== 'all') params.set('kelas', classFilter);
    if (dateStr) params.set('date', dateStr);
    const qs = params.toString();
    const res = await apiFetch(`/api/absen-sholat${qs ? `?${qs}` : ''}`);
    if (res.ok && res.data?.success) {
      return res.data;
    }
  } catch (e) {
    console.error('Failed to get prayer attendance:', e);
  }
  return { success: false, date: dateStr || getJakartaToday(), data: [], summary: { totalStudents: 0, dzuhurCount: 0, asharCount: 0, lengkapCount: 0 } };
}

export async function savePrayerAttendance(date, records) {
  try {
    const res = await apiFetch('/api/absen-sholat', {
      method: 'POST',
      body: { date, records },
    });
    return formatMutationResponse(res, 'Gagal menyimpan absensi sholat.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

/* ============================================================
   ATURAN POIN & POIN SIKAP SISWA
   ============================================================ */
export async function getBehaviorRules() {
  try {
    const res = await apiFetch('/api/aturan-poin');
    if (res.ok && Array.isArray(res.data)) return res.data;
  } catch (e) {
    console.error('Failed to get behavior rules:', e);
  }
  return [];
}

export async function addBehaviorRule(data) {
  try {
    const res = await apiFetch('/api/aturan-poin', { method: 'POST', body: data });
    return formatMutationResponse(res, 'Gagal menambahkan aturan poin.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function updateBehaviorRule(id, data) {
  try {
    const res = await apiFetch(`/api/aturan-poin/${encodeURIComponent(id)}`, { method: 'PUT', body: data });
    return formatMutationResponse(res, 'Gagal memperbarui aturan poin.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function deleteBehaviorRule(id) {
  try {
    const res = await apiFetch(`/api/aturan-poin/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return formatMutationResponse(res, 'Gagal menghapus aturan poin.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function getBehaviorPoints(siswaIdFilter) {
  try {
    const url = siswaIdFilter ? `/api/poin-sikap?siswaId=${encodeURIComponent(siswaIdFilter)}` : '/api/poin-sikap';
    const res = await apiFetch(url);
    if (res.ok && Array.isArray(res.data)) return res.data;
  } catch (e) {
    console.error('Failed to get behavior points:', e);
  }
  return [];
}

export async function addBehaviorPoint(data) {
  try {
    const res = await apiFetch('/api/poin-sikap', { method: 'POST', body: data });
    return formatMutationResponse(res, 'Gagal mencatat poin sikap.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function deleteBehaviorPoint(id) {
  try {
    const res = await apiFetch(`/api/poin-sikap/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return formatMutationResponse(res, 'Gagal menghapus catatan poin.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function getStudentBehaviorSummary(siswaId) {
  const points = await getBehaviorPoints(siswaId);
  const totalPositif = points.filter(p => p.poin > 0).reduce((sum, p) => sum + p.poin, 0);
  const totalNegatif = points.filter(p => p.poin < 0).reduce((sum, p) => sum + p.poin, 0);
  return { totalPositif, totalNegatif, totalPoin: totalPositif + totalNegatif, jumlahCatatan: points.length };
}

/* ============================================================
   PEMBAYARAN SPP & KEUANGAN SISWA (API-BACKED)
   ============================================================ */
export async function getPayments(filtersOrStudentId = {}) {
  try {
    const params = new URLSearchParams();
    if (typeof filtersOrStudentId === 'string') {
      params.set('studentId', filtersOrStudentId);
    } else if (filtersOrStudentId && typeof filtersOrStudentId === 'object') {
      if (filtersOrStudentId.studentId) params.set('studentId', filtersOrStudentId.studentId);
      if (filtersOrStudentId.status && filtersOrStudentId.status !== 'all') params.set('status', filtersOrStudentId.status);
      if (filtersOrStudentId.kelas && filtersOrStudentId.kelas !== 'all') params.set('kelas', filtersOrStudentId.kelas);
      if (filtersOrStudentId.search) params.set('search', filtersOrStudentId.search);
      if (filtersOrStudentId.page) params.set('page', String(filtersOrStudentId.page));
      if (filtersOrStudentId.limit) params.set('limit', String(filtersOrStudentId.limit));
    }
    const qs = params.toString();
    const res = await apiFetch(`/api/pembayaran${qs ? `?${qs}` : ''}`);
    if (res.ok && res.data?.success) {
      return typeof filtersOrStudentId === 'string' ? res.data.data || [] : res.data;
    }
  } catch (e) {
    console.error('Failed to get payments:', e);
  }
  return typeof filtersOrStudentId === 'string'
    ? []
    : { success: false, data: [], summary: { totalTagihan: 0, totalTerbayar: 0, totalTunggakan: 0, countLunas: 0, countCicilan: 0, countBelum: 0 } };
}

export async function createPayment(data) {
  try {
    const res = await apiFetch('/api/pembayaran', { method: 'POST', body: data });
    return formatMutationResponse(res, 'Gagal menambahkan tagihan pembayaran.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function updatePayment(id, data) {
  try {
    const res = await apiFetch(`/api/pembayaran/${encodeURIComponent(id)}`, { method: 'PUT', body: data });
    return formatMutationResponse(res, 'Gagal memperbarui pembayaran.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function deletePayment(id) {
  try {
    const res = await apiFetch(`/api/pembayaran/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return formatMutationResponse(res, 'Gagal menghapus data pembayaran.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

/* ============================================================
   NILAI SISWA (FULL CRUD)
   ============================================================ */
export async function getGrades(studentIdFilter, filters = {}) {
  try {
    const params = new URLSearchParams();
    if (studentIdFilter) params.set('studentId', studentIdFilter);
    if (filters.kelas) params.set('kelas', filters.kelas);
    if (filters.subject) params.set('subject', filters.subject);
    if (filters.type) params.set('type', filters.type);
    const qs = params.toString();
    const res = await apiFetch(`/api/nilai${qs ? `?${qs}` : ''}`);
    if (res.ok && Array.isArray(res.data)) return res.data;
  } catch (e) {
    console.error('Failed to get grades:', e);
  }
  return [];
}

export async function addGrade(data) {
  try {
    const res = await apiFetch('/api/nilai', { method: 'POST', body: data });
    return formatMutationResponse(res, 'Gagal menyimpan nilai.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function updateGrade(id, data) {
  try {
    const res = await apiFetch(`/api/nilai/${encodeURIComponent(id)}`, { method: 'PUT', body: data });
    return formatMutationResponse(res, 'Gagal memperbarui nilai.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function deleteGrade(id) {
  try {
    const res = await apiFetch(`/api/nilai/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return formatMutationResponse(res, 'Gagal menghapus nilai.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

/* ============================================================
   DASHBOARD STATS (SERVER-AGGREGATED)
   ============================================================ */
export async function getDashboardStats({ force = false } = {}) {
  try {
    const endpoint = force ? '/api/dashboard/stats?force=1' : '/api/dashboard/stats';
    const res = await apiFetch(endpoint);
    if (res.ok && res.data) {
      return {
        ...res.data,
        todayDuty: dutyScheduleList.filter(d => d.hari === res.data.today),
      };
    }
  } catch (e) {
    console.error('Failed to get dashboard stats:', e);
  }
  return {
    totalStudents: 0,
    totalTeachers: 0,
    totalClasses: 0,
    totalNews: 0,
    totalPpdb: 0,
    pendingPpdb: 0,
    todayScheduleCount: 0,
    activeAcademicYear: '-',
    teacherAttendanceToday: { hadir: 0, izin: 0, sakit: 0, alpha: 0 },
    studentAttendanceToday: { hadir: 0, izin: 0, sakit: 0, alpha: 0, bolos: 0 },
    upcomingEvents: [],
    todayDuty: [],
    todaySchedule: [],
  };
}

/* ============================================================
   PROFIL SISWA (RAPOR KARAKTER & KEHADIRAN)
   ============================================================ */
export async function getStudentProfile(studentId) {
  const [students, piketRecords, mapelRecords, points] = await Promise.all([
    getStudents(),
    getAttendance(),
    getSubjectAttendance(),
    getBehaviorPoints(studentId),
  ]);
  const student = students.find(s => s.id === studentId);
  if (!student) return null;

  const studentPiket = piketRecords.filter(a => a.studentId === studentId);
  const piketSummary = { hadir: 0, izin: 0, sakit: 0, alpha: 0, total: 0 };
  studentPiket.forEach(att => {
    ['statusPagi', 'statusSore'].forEach(sesi => {
      if (att[sesi] === 'hadir') piketSummary.hadir++;
      else if (att[sesi] === 'izin') piketSummary.izin++;
      else if (att[sesi] === 'sakit') piketSummary.sakit++;
      else if (att[sesi] === 'alpha') piketSummary.alpha++;
    });
  });
  piketSummary.total = piketSummary.hadir + piketSummary.izin + piketSummary.sakit + piketSummary.alpha;

  const studentMapel = mapelRecords.filter(a => a.studentId === studentId);
  const mapelSummary = {};
  studentMapel.forEach(att => {
    if (!mapelSummary[att.subject]) {
      mapelSummary[att.subject] = { hadir: 0, izin: 0, sakit: 0, alpha: 0, total: 0 };
    }
    if (att.status === 'hadir') mapelSummary[att.subject].hadir++;
    else if (att.status === 'izin') mapelSummary[att.subject].izin++;
    else if (att.status === 'sakit') mapelSummary[att.subject].sakit++;
    else if (att.status === 'alpha') mapelSummary[att.subject].alpha++;
    mapelSummary[att.subject].total++;
  });

  const attitudeRecords = points.length > 0
    ? points.map(p => ({
        id: p.id,
        studentId: p.siswaId,
        date: p.tanggal,
        category: p.poin >= 0 ? 'Prestasi' : 'Pelanggaran',
        note: `${p.aturanNama}${p.keterangan ? ` — ${p.keterangan}` : ''}`,
        points: p.poin,
      }))
    : studentAttitudeList.filter(a => a.studentId === studentId);

  return {
    student,
    piketSummary,
    mapelSummary,
    attitudeRecords,
  };
}

/* ============================================================
   BERITA & ARTIKEL PUBLIK (FULL CRUD)
   ============================================================ */
export async function getNews(includeDrafts = false) {
  try {
    const url = includeDrafts ? '/api/berita?all=1' : '/api/berita';
    const res = await apiFetch(url);
    if (res.ok && Array.isArray(res.data)) return res.data;
  } catch (e) {
    console.error('Failed to get news:', e);
  }
  return [];
}

export async function getNewsById(id) {
  try {
    const res = await apiFetch(`/api/berita/${encodeURIComponent(id)}`);
    if (res.ok && res.data && res.data.id) return res.data;
  } catch (e) {
    console.error('Failed to get news by id:', e);
  }
  return null;
}

export async function addNews(data) {
  try {
    const res = await apiFetch('/api/berita', { method: 'POST', body: data });
    return formatMutationResponse(res, 'Gagal menerbitkan berita.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function updateNews(id, data) {
  try {
    const res = await apiFetch(`/api/berita/${encodeURIComponent(id)}`, { method: 'PUT', body: data });
    return formatMutationResponse(res, 'Gagal memperbarui berita.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function deleteNews(id) {
  try {
    const res = await apiFetch(`/api/berita/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return formatMutationResponse(res, 'Gagal menghapus berita.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function getInternalNews(options = {}) {
  try {
    const qs = options.includeExpired ? '?includeExpired=1' : '';
    const res = await apiFetch(`/api/berita/internal${qs}`);
    if (res.ok && Array.isArray(res.data?.data)) return res.data.data;
  } catch (e) {
    console.error('Failed to get internal news:', e);
  }
  return [];
}

export async function getMyNewsSubmissions() {
  try {
    const res = await apiFetch('/api/berita/mine');
    if (res.ok && Array.isArray(res.data?.data)) return res.data.data;
  } catch (e) {
    console.error('Failed to get my news submissions:', e);
  }
  return [];
}

export async function getEditorialQueue(filters = {}) {
  try {
    const params = new URLSearchParams();
    if (filters.status && filters.status !== 'all') params.set('status', filters.status);
    if (filters.visibility && filters.visibility !== 'all') params.set('visibility', filters.visibility);
    const qs = params.toString();
    const res = await apiFetch(`/api/berita/queue${qs ? `?${qs}` : ''}`);
    if (res.ok && res.data?.success) {
      return {
        items: Array.isArray(res.data.data) ? res.data.data : [],
        counts: res.data.counts || {},
      };
    }
  } catch (e) {
    console.error('Failed to get editorial queue:', e);
  }
  return { items: [], counts: {} };
}

export async function reviewNewsArticle(id, payload) {
  try {
    const res = await apiFetch(`/api/berita/${encodeURIComponent(id)}/review`, {
      method: 'PUT',
      body: payload,
    });
    return formatMutationResponse(res, 'Gagal memproses moderasi artikel.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

/* ============================================================
   PENDAFTARAN TERPADU (PPDB ONLINE & OFFLINE) + VERIFIKASI ADMIN
   ============================================================ */
export async function getPPDBPublicConfig() {
  try {
    const res = await apiFetch('/api/ppdb/public-config', { skipAuthExpiry: true });
    if (res.ok && res.data?.data) return { success: true, data: res.data.data };
    return { success: false, error: res.data?.error || 'Gagal memuat pengaturan PPDB.' };
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function getPPDBConfig() {
  try {
    const res = await apiFetch('/api/ppdb/config');
    if (res.ok && res.data?.data) return { success: true, data: res.data.data };
    return { success: false, error: res.data?.error || 'Gagal memuat pengaturan PPDB.' };
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function savePPDBConfig(payload) {
  try {
    const res = await apiFetch('/api/ppdb/config', {
      method: 'PUT',
      body: payload,
    });
    return formatMutationResponse(res, 'Gagal menyimpan pengaturan PPDB.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function submitPPDB(data) {
  try {
    const res = await apiFetch('/api/ppdb', {
      method: 'POST',
      skipAuthExpiry: true,
      body: data,
    });
    const raw = res.data || {};
    if (!res.ok || raw.success === false) {
      return {
        success: false,
        closed: Boolean(raw.closed),
        duplicate: Boolean(raw.duplicate),
        nextChallenge: raw.nextChallenge || null,
        error: raw.error || 'Gagal mengirim formulir pendaftaran.',
      };
    }
    return {
      success: true,
      data: raw.data,
      record: raw.data,
      packetToken: raw.packetToken || null,
      packetExpiresAt: raw.packetExpiresAt || null,
      feeBreakdown: raw.feeBreakdown || null,
      ppdbMeta: raw.ppdbMeta || null,
      nextChallenge: raw.nextChallenge || null,
      message: raw.message || 'Pendaftaran berhasil dikirim.',
    };
  } catch {
    return { success: false, error: 'Gagal menghubungi server pendaftaran.' };
  }
}

export async function submitOfflinePPDB(data) {
  try {
    const res = await apiFetch('/api/ppdb/offline', {
      method: 'POST',
      body: data,
    });
    const raw = res.data || {};
    if (!res.ok || raw.success === false) {
      return { success: false, error: raw.error || 'Gagal menyimpan pendaftaran loket offline.' };
    }
    return {
      success: true,
      data: raw.data,
      record: raw.data,
      packetToken: raw.packetToken || null,
      packetExpiresAt: raw.packetExpiresAt || null,
      feeBreakdown: raw.feeBreakdown || null,
      ppdbMeta: raw.ppdbMeta || null,
      message: raw.message || 'Pendaftar loket offline berhasil dicatat.',
    };
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function getPPDBPacketByToken(token) {
  try {
    const res = await apiFetch(`/api/ppdb/packet?token=${encodeURIComponent(token || '')}`, {
      skipAuthExpiry: true,
    });
    const raw = res.data || {};
    if (!res.ok || raw.success === false) {
      return {
        success: false,
        expired: Boolean(raw.expired || res.status === 410),
        ppdbContactWhatsapp: raw.ppdbContactWhatsapp || '',
        error: raw.error || 'Tautan berkas pendaftaran tidak valid atau sudah kedaluwarsa.',
      };
    }
    return {
      success: true,
      data: raw.data,
      record: raw.data,
      feeBreakdown: raw.feeBreakdown || null,
      ppdbMeta: raw.ppdbMeta || null,
      expiresAt: raw.expiresAt || null,
    };
  } catch {
    return { success: false, error: 'Gagal terhubung ke server.' };
  }
}

export async function getAdminPPDBPacket(id) {
  try {
    const res = await apiFetch(`/api/ppdb/${encodeURIComponent(id)}/packet`);
    const raw = res.data || {};
    if (!res.ok || raw.success === false) {
      return { success: false, error: raw.error || 'Gagal memuat berkas pendaftar.' };
    }
    return {
      success: true,
      isCopy: Boolean(raw.isCopy),
      data: raw.data,
      record: raw.data,
      packetToken: raw.packetToken || null,
      packetExpiresAt: raw.packetExpiresAt || null,
      feeBreakdown: raw.feeBreakdown || null,
      ppdbMeta: raw.ppdbMeta || null,
    };
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function getPPDBList(filters = {}) {
  try {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.major) params.set('major', filters.major);
    const qs = params.toString();
    const res = await apiFetch(`/api/ppdb${qs ? `?${qs}` : ''}`);
    if (res.ok && Array.isArray(res.data)) return res.data;
  } catch (e) {
    console.error('Failed to get PPDB list:', e);
  }
  return [];
}

export async function updatePPDBRecord(id, payload) {
  try {
    const res = await apiFetch(`/api/ppdb/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
    });
    return formatMutationResponse(res, 'Gagal memperbarui data pendaftaran.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function updatePPDBStatus(id, { status, notes }) {
  return updatePPDBRecord(id, { status, notes });
}

export async function deletePPDB(id) {
  try {
    const res = await apiFetch(`/api/ppdb/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return formatMutationResponse(res, 'Gagal menghapus data pendaftaran.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function getPpdbBridgeCandidates() {
  try {
    const res = await apiFetch('/api/ppdb/bridge-candidates');
    if (res.ok && res.data?.success) return res.data;
    return { success: false, error: res.data?.error || 'Gagal memuat kandidat siswa PPDB.', data: [] };
  } catch {
    return { success: false, error: 'Gagal menghubungi server.', data: [] };
  }
}

export async function importPpdbBridgeCandidates(candidateIds = null) {
  try {
    const res = await apiFetch('/api/ppdb/bridge-import', {
      method: 'POST',
      body: candidateIds ? { candidateIds } : {},
    });
    return formatMutationResponse(res, 'Gagal mengimpor siswa PPDB.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

/* ============================================================
   AUDIT TRAIL, PENGATURAN SEKOLAH, NOTIFIKASI & BACKUP
   ============================================================ */
export async function getAuditLogs({ action = 'all', search = '', page = 1, limit = 25 } = {}) {
  try {
    const params = new URLSearchParams();
    if (action && action !== 'all') params.set('action', action);
    if (search) params.set('search', search);
    params.set('page', String(page));
    params.set('limit', String(limit));
    const res = await apiFetch(`/api/audit-logs?${params.toString()}`);
    if (res.ok && res.data?.success) return res.data;
  } catch (e) {
    console.error('Failed to get audit logs:', e);
  }
  return { success: false, data: [], actions: [], pagination: { page: 1, limit, total: 0, totalPages: 1 } };
}

export async function getSchoolConfig() {
  try {
    const res = await apiFetch('/api/school-config');
    if (res.ok && res.data?.success) return res.data.data;
  } catch (e) {
    console.error('Failed to get school config:', e);
  }
  return null;
}

export async function updateSchoolConfig(payload) {
  try {
    const res = await apiFetch('/api/school-config', { method: 'PUT', body: payload });
    return formatMutationResponse(res, 'Gagal menyimpan konfigurasi sekolah.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function getNotifications({ page = 1, limit = 20, unreadOnly = false, eventType = 'all' } = {}) {
  try {
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', String(limit));
    if (unreadOnly) params.set('unreadOnly', 'true');
    if (eventType && eventType !== 'all') params.set('eventType', eventType);
    const res = await apiFetch(`/api/notifications?${params.toString()}`);
    if (res.ok && res.data?.success) return res.data;
  } catch (e) {
    console.error('Failed to get notifications:', e);
  }
  return { success: false, data: [], unreadCount: 0, pagination: { page: 1, limit, total: 0, totalPages: 1 } };
}

export async function markNotificationRead(id) {
  try {
    const res = await apiFetch(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'PUT' });
    return formatMutationResponse(res, 'Gagal menandai notifikasi dibaca.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function markAllNotificationsRead() {
  try {
    const res = await apiFetch('/api/notifications/read-all', { method: 'PUT' });
    return formatMutationResponse(res, 'Gagal menandai semua notifikasi.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function testNotificationWebhook(payload = {}) {
  try {
    const res = await apiFetch('/api/notifications/test-webhook', { method: 'POST', body: payload });
    return formatMutationResponse(res, 'Gagal mengirim tes notifikasi.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function triggerDailyBackup() {
  try {
    const res = await apiFetch('/api/system/backup-trigger', { method: 'POST' });
    return formatMutationResponse(res, 'Gagal menjalankan verifikasi backup harian.');
  } catch {
    return { success: false, error: 'Gagal menghubungi server.' };
  }
}

export async function downloadSystemBackup() {
  try {
    const res = await fetch('/api/system/backup-export', {
      credentials: 'include',
      headers: getAuthHeaders({ 'X-Requested-With': 'XMLHttpRequest' }),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => null);
      return { success: false, error: errData?.error || 'Gagal mengunduh backup database.' };
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const dateTag = getJakartaToday();
    const a = document.createElement('a');
    a.href = url;
    a.download = `sia-mu4ra-backup-${dateTag}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return { success: true, message: `Backup snapshot (sia-mu4ra-backup-${dateTag}.json) berhasil diunduh.` };
  } catch {
    return { success: false, error: 'Gagal menghubungi server backup.' };
  }
}

