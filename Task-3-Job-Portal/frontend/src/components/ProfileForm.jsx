
import { useEffect, useState } from "react";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function ProfileForm() {
  const { user, login } = useAuth();

  const [form, setForm] = useState({
    linkedinUrl: user?.linkedinUrl || "",
    githubUrl: user?.githubUrl || "",
    portfolioUrl: user?.portfolioUrl || "",
    websiteUrl: user?.websiteUrl || "",
    skills: user?.skills || "",
    achievements: user?.achievements || "",
    leadershipExperience: user?.leadershipExperience || "",
    teamworkExperience: user?.teamworkExperience || "",
    individualContributions: user?.individualContributions || "",
  });

  const [photoUrl, setPhotoUrl] = useState(null);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let objectUrl;

    async function loadPhoto() {
      if (!user?.id) return;

      try {
        const blob = await api.getProfilePhotoBlob(user.id);

        if (blob) {
          objectUrl = URL.createObjectURL(blob);
          setPhotoUrl(objectUrl);
        }
      } catch (err) {
        console.error("Profile photo loading failed:", err);
      }
    }

    loadPhoto();

    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [user?.id]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handlePhotoSelect = (event) => {
    const file = event.target.files?.[0];

    setMessage("");
    setError("");

    if (!file) return;

    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Select a PNG, JPG or WEBP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Profile photo must not exceed 2 MB.");
      event.target.value = "";
      return;
    }

    setSelectedPhoto(file);

    const preview = URL.createObjectURL(file);
    setPhotoUrl((previous) => {
      if (previous) URL.revokeObjectURL(previous);
      return preview;
    });
  };

  const handlePhotoUpload = async () => {
    if (!selectedPhoto || !user?.id) {
      setError("Please select a profile photo first.");
      return;
    }

    try {
      setPhotoLoading(true);
      setError("");
      setMessage("");

      await api.uploadProfilePhoto(user.id, selectedPhoto);

      setSelectedPhoto(null);
      setMessage("Profile photo updated successfully!");

    } catch (err) {
      setError(err.message || "Photo upload failed.");
    } finally {
      setPhotoLoading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setMessage("");
      setError("");

      await api.updateProfile(user.id, form);

      login({
        ...user,
        ...form,
      });

      setMessage("Your professional profile has been saved!");

    } catch (err) {
      setError(err.message || "Unable to save profile.");
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = {
    width: "100%",
    padding: "11px 13px",
    border: "1px solid #d7dce5",
    borderRadius: "8px",
    fontSize: "14px",
    boxSizing: "border-box",
    background: "#fff",
  };

  const labelStyle = {
    display: "block",
    fontWeight: 600,
    marginBottom: "7px",
    fontSize: "14px",
    color: "#344054",
  };

  const fields = [
    {
      title: "Professional Links",
      items: [
        ["linkedinUrl", "LinkedIn URL", "https://linkedin.com/in/yourname"],
        ["githubUrl", "GitHub URL", "https://github.com/yourname"],
        ["portfolioUrl", "Portfolio URL", "https://yourportfolio.com"],
        ["websiteUrl", "Personal Website", "https://yourwebsite.com"],
      ],
    },
    {
      title: "Skills & Achievements",
      items: [
        ["skills", "Technical Skills", "Java, React, Spring Boot, SQL"],
        ["achievements", "Achievements", "Your achievements and certifications"],
      ],
    },
    {
      title: "Experience & Contributions",
      items: [
        ["leadershipExperience", "Leadership Experience", "Describe your leadership experience"],
        ["teamworkExperience", "Teamwork Experience", "Describe how you work in a team"],
        ["individualContributions", "Individual Contributions", "Describe your individual project contributions"],
      ],
    },
  ];

  return (
    <section
      style={{
        background: "#fff",
        border: "1px solid #e6eaf0",
        borderRadius: "14px",
        padding: "24px",
        marginTop: "24px",
        boxShadow: "0 4px 18px rgba(16,24,40,0.04)",
      }}
    >
      <h2 style={{ marginTop: 0, marginBottom: "6px" }}>
        Professional Profile
      </h2>

      <p style={{ color: "#667085", marginTop: 0 }}>
        Build your professional identity and help recruiters understand your skills.
      </p>

      {/* Profile Photo */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "20px",
          padding: "20px",
          background: "#f8fafc",
          borderRadius: "12px",
          margin: "20px 0",
          flexWrap: "wrap",
        }}
      >
        {photoUrl ? (
          <img
            src={photoUrl}
            alt="Candidate profile"
            style={{
              width: "100px",
              height: "100px",
              borderRadius: "50%",
              objectFit: "cover",
              border: "3px solid #dbeafe",
            }}
          />
        ) : (
          <div
            style={{
              width: "100px",
              height: "100px",
              borderRadius: "50%",
              background: "#dbeafe",
              color: "#1d4ed8",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              fontSize: "32px",
              fontWeight: 700,
            }}
          >
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </div>
        )}

        <div style={{ flex: 1, minWidth: "180px" }}>
          <h3 style={{ margin: "0 0 5px" }}>Profile Photo</h3>
          <p style={{ color: "#667085", fontSize: "13px", margin: "0 0 12px" }}>
            Upload a professional photo. PNG, JPG or WEBP, maximum 2 MB.
          </p>

          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handlePhotoSelect}
          />

          {selectedPhoto && (
            <button
              type="button"
              onClick={handlePhotoUpload}
              disabled={photoLoading}
              style={{
                display: "block",
                marginTop: "12px",
                padding: "10px 18px",
                border: "none",
                borderRadius: "8px",
                background: "#2563eb",
                color: "#fff",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              {photoLoading ? "Uploading..." : "Save Profile Photo"}
            </button>
          )}
        </div>
      </div>

      {message && (
        <p style={{ color: "#15803d", fontWeight: 600 }}>
          {message}
        </p>
      )}

      {error && (
        <p style={{ color: "#dc2626", fontWeight: 600 }}>
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit}>
        {fields.map((section) => (
          <div key={section.title} style={{ marginTop: "26px" }}>
            <h3
              style={{
                borderBottom: "1px solid #eaecf0",
                paddingBottom: "10px",
                marginBottom: "18px",
              }}
            >
              {section.title}
            </h3>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: "18px",
              }}
            >
              {section.items.map(([name, label, placeholder]) => (
                <div key={name}>
                  <label htmlFor={name} style={labelStyle}>
                    {label}
                  </label>

                  {["skills", "achievements", "leadershipExperience",
                    "teamworkExperience", "individualContributions"].includes(name) ? (
                    <textarea
                      id={name}
                      name={name}
                      value={form[name]}
                      onChange={handleChange}
                      placeholder={placeholder}
                      rows={4}
                      style={{
                        ...inputStyle,
                        resize: "vertical",
                      }}
                    />
                  ) : (
                    <input
                      id={name}
                      name={name}
                      type="url"
                      value={form[name]}
                      onChange={handleChange}
                      placeholder={placeholder}
                      style={inputStyle}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}

        <button
          type="submit"
          disabled={saving}
          style={{
            marginTop: "25px",
            padding: "12px 24px",
            border: "none",
            borderRadius: "8px",
            background: "#2563eb",
            color: "#fff",
            fontSize: "15px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {saving ? "Saving..." : "Save Professional Profile"}
        </button>
      </form>
    </section>
  );
}
