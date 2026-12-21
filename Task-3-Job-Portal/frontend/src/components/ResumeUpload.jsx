
import { useRef, useState } from "react";
import { FileText, UploadCloud, Download, Trash2 } from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function ResumeUpload() {
  const { user, login } = useAuth();
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);

  const chooseFile = (selected) => {
    setMessage("");

    if (!selected) return;

    const extension = selected.name.split(".").pop().toLowerCase();
    const allowed = ["pdf", "doc", "docx"];

    if (!allowed.includes(extension)) {
      setMessage("Only PDF, DOC and DOCX files are accepted.");
      return;
    }

    if (selected.size > 5 * 1024 * 1024) {
      setMessage("Your resume must be smaller than 5 MB.");
      return;
    }

    setFile(selected);
  };

  const upload = async () => {
    if (!file) {
      setMessage("Please choose a resume first.");
      return;
    }

    setUploading(true);
    setMessage("");

    try {
      await api.uploadResume(user.id, file);

      login({
        ...user,
        resumeFileName: file.name,
      });

      setMessage("Resume uploaded successfully.");
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
    } catch (error) {
      setMessage(error.message || "Resume upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const download = () => {
    window.open(`/api/users/${user.id}/resume`, "_blank");
  };

  return (
    <section className="resume-panel panel">
      <div className="dashboard-section-heading">
        <div>
          <span className="section-kicker">YOUR APPLICATION DOCUMENT</span>
          <h2>Resume</h2>
          <p>Upload a current resume to support your applications.</p>
        </div>
        <FileText size={28} className="section-icon" />
      </div>

      <div className="resume-dropzone">
        <UploadCloud size={32} />
        <strong>{file ? file.name : "Upload your resume"}</strong>
        <span>PDF, DOC or DOCX · Maximum 5 MB</span>

        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.doc,.docx"
          onChange={(e) => chooseFile(e.target.files?.[0])}
        />

        <button
          type="button"
          className="btn btn-outline"
          onClick={() => fileRef.current?.click()}
        >
          Choose file
        </button>
      </div>

      {file && (
        <button className="btn btn-primary full-width" onClick={upload} disabled={uploading}>
          {uploading ? "Uploading..." : "Upload selected resume"}
        </button>
      )}

      {user?.resumeFileName && (
        <div className="uploaded-resume">
          <FileText size={22} />
          <div>
            <strong>{user.resumeFileName}</strong>
            <span>Uploaded resume</span>
          </div>
          <button type="button" onClick={download} title="Download resume">
            <Download size={18} />
          </button>
        </div>
      )}

      {message && <div className="notice">{message}</div>}
    </section>
  );
}
