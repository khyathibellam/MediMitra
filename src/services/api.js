const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000/api';

const TOKEN_STORAGE_KEY = 'medimitra_auth_token';

export function getAuthToken() {
  return (
    sessionStorage.getItem(TOKEN_STORAGE_KEY) ||
    localStorage.getItem(TOKEN_STORAGE_KEY) ||
    null
  );
}

export function setAuthToken(token, rememberMe = false) {
  clearAuthToken();
  if (!token) return;
  if (rememberMe) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  }
}

export function clearAuthToken() {
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

async function apiRequest(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    const err = new Error(
      'Unable to reach the MediMitra backend server. Make sure Flask is running on http://127.0.0.1:5000.'
    );
    err.isNetworkError = true;
    throw err;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    const err = new Error(data?.error || `Request failed (${response.status}).`);
    err.status = response.status;
    err.fieldErrors = data?.errors || null;
    throw err;
  }

  return data;
}

export function registerUser(payload) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginUser(payload) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchProfile() {
  return apiRequest('/profile', { method: 'GET' });
}

export function predictDiabetesRisk(payload) {
  return apiRequest('/predict', {
    method: 'POST',
    body: JSON.stringify({
      Pregnancies: payload.Pregnancies ?? payload.pregnancies,
      Glucose: payload.Glucose ?? payload.glucose,
      BloodPressure: payload.BloodPressure ?? payload.bloodPressure,
      SkinThickness: payload.SkinThickness ?? payload.skinThickness,
      Insulin: payload.Insulin ?? payload.insulin,
      BMI: payload.BMI ?? payload.bmi,
      DiabetesPedigreeFunction:
        payload.DiabetesPedigreeFunction ?? payload.diabetesPedigreeFunction,
      Age: payload.Age ?? payload.age,
    }),
  });
}

export function explainDiabetesRisk(payload) {
  return apiRequest('/explain', {
    method: 'POST',
    body: JSON.stringify({
      Pregnancies: payload.Pregnancies ?? payload.pregnancies,
      Glucose: payload.Glucose ?? payload.glucose,
      BloodPressure: payload.BloodPressure ?? payload.bloodPressure,
      SkinThickness: payload.SkinThickness ?? payload.skinThickness,
      Insulin: payload.Insulin ?? payload.insulin,
      BMI: payload.BMI ?? payload.bmi,
      DiabetesPedigreeFunction:
        payload.DiabetesPedigreeFunction ?? payload.diabetesPedigreeFunction,
      Age: payload.Age ?? payload.age,
    }),
  });
}

export function explainSavedAssessment(numericId) {
  return apiRequest(`/assessments/${numericId}/explain`, { method: 'GET' });
}

export function createAssessment(payload) {
  return apiRequest('/assessments', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchAssessments() {
  return apiRequest('/assessments', { method: 'GET' });
}

export function fetchAssessmentById(numericId) {
  return apiRequest(`/assessments/${numericId}`, { method: 'GET' });
}

export function deleteAssessment(numericId) {
  return apiRequest(`/assessments/${numericId}`, { method: 'DELETE' });
}
