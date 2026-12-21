
const API_BASE = "/api";

async function request(endpoint, options = {}) {
  const token = localStorage.getItem("careerhub_token");
  const isFormData = options.body instanceof FormData;

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message || data?.detail || data?.error ||
      `Request failed: ${response.status}`
    );
  }

  return data;
}

async function getProfilePhotoBlob(id) {
  const token = localStorage.getItem("careerhub_token");

  const response = await fetch(
    `${API_BASE}/users/${id}/profile-photo`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }
  );

  if (!response.ok) {
    if (response.status === 404) return null;
    throw new Error("Unable to load profile photo");
  }

  return response.blob();
}

export const api = {
  // Jobs
  getJobs: () => request("/jobs"),
  getJobsByRecruiter: (id) => request(`/jobs/recruiter/${id}`),
  getJob: (id) => request(`/jobs/${id}`),
  searchJobs: (keyword) =>
    request(`/jobs/search?keyword=${encodeURIComponent(keyword)}`),

  createJob: (job) =>
    request("/jobs", {
      method: "POST",
      body: JSON.stringify(job),
    }),

  deleteJob: (id) =>
    request(`/jobs/${id}`, { method: "DELETE" }),

  // Authentication
  register: (user) =>
    request("/users/register", {
      method: "POST",
      body: JSON.stringify(user),
    }),

  login: (credentials) =>
    request("/users/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    }),

  verifyEmailOtp: (data) =>
    request("/users/verify-email", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  resendEmailOtp: (data) =>
    request("/users/resend-otp", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // Candidate profile
  updateProfile: (id, profile) =>
    request(`/users/${id}/profile`, {
      method: "PUT",
      body: JSON.stringify(profile),
    }),

  // Resume
  uploadResume: (id, file) => {
    const formData = new FormData();
    formData.append("file", file);

    return request(`/users/${id}/resume`, {
      method: "POST",
      body: formData,
    });
  },

  // Profile photo
  uploadProfilePhoto: (id, file) => {
    const formData = new FormData();
    formData.append("file", file);

    return request(`/users/${id}/profile-photo`, {
      method: "POST",
      body: formData,
    });
  },

  getProfilePhotoBlob,

  // Applications
  applyForJob: (application) =>
    request("/applications", {
      method: "POST",
      body: JSON.stringify(application),
    }),

  getCandidateApplications: (id) =>
    request(`/applications/candidate/${id}`),

  getRecruiterApplications: (id) =>
    request(`/applications/recruiter/${id}`),

  updateApplicationStatus: (id, status) =>
    request(`/applications/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
};
