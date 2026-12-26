import { useState } from 'react';
import { api, type User } from './api';
import './Login.css';

function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function login() {
    setError('');
    setSending(true);
    try {
      onLogin(await api<User>('/auth/login', 'POST', { username, password }));
    } catch (e) {
      setError((e as Error).message);
      setSending(false);
    }
  }

  return (
    <div className="login">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          login();
        }}
      >
        <h1>AXIS Control</h1>
        <label>
          Usuario
          <input value={username} onChange={(e) => setUsername(e.target.value)}
            autoComplete="username" required autoFocus />
        </label>
        <label>
          Contraseña
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password" required />
        </label>
        {error && <p role="alert">{error}</p>}
        <button disabled={sending}>Ingresar</button>
      </form>
    </div>
  );
}

export default Login;