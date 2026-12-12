import React, { useState } from "react";
import Dialog from "./Dialog";
import Icon from "./Icon";

export default function LoginDialog({ onClose, onSignIn, busy }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  return (
    <Dialog
      label="Masuk ke studio editorial"
      className="login-dialog"
      onClose={onClose}
      closeDisabled={busy}
    >
      <span className="brand-mark login-mark">n.</span>
      <p className="eyebrow">WELCOME BACK, WRITER</p>
      <h2>
        Cerita berikutnya
        <br />
        dimulai di sini.
      </h2>
      <p>Masuk dengan akun editorial yang telah diberi akses ke NewsHub.</p>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          setError("");
          const failure = await onSignIn(email.trim(), password);
          if (failure) setError(failure);
        }}
      >
        <label>
          Email
          <input
            type="email"
            required
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="nama@email.com"
            autoFocus
          />
        </label>
        <label>
          Kata sandi
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Kata sandi akunmu"
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="button button-primary" disabled={busy}>
          {busy ? "Sedang masuk…" : "Masuk ke studio"}
          <Icon name="arrow" size={18} />
        </button>
      </form>
      <p className="small-note">
        Belum punya akses? Hubungi pengelola NewsHub untuk undangan akun.
      </p>
    </Dialog>
  );
}
