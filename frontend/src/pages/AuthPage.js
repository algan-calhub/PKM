import { useState } from 'react';
import { api } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';
import { Eye, EyeOff, BarChart3, Zap, Shield, Users } from 'lucide-react';

const AuthPage = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const data = isLogin
        ? { username, password }
        : { username, password, email };

      const response = await api.post(endpoint, data);
      const { access_token, user } = response.data;

      toast.success(isLogin ? 'Willkommen zurück!' : 'Konto erfolgreich erstellt!');
      onLogin(user, access_token);
      
      // Force page reload to ensure state is properly updated
      setTimeout(() => {
        window.location.href = '/';
      }, 500);
    } catch (error) {
      const message = error.response?.data?.detail || 'Ein Fehler ist aufgetreten';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const features = [
    {
      icon: BarChart3,
      title: 'Organisiert & Strukturiert',
      description: 'Projekte, Ordner und Seiten in einer Hierarchie verwalten'
    },
    {
      icon: Zap,
      title: 'Schnell & Effizient',
      description: 'Markdown Export/Import, API-Integration und Webhooks'
    },
    {
      icon: Shield,
      title: 'Sicher & Privat',
      description: 'Deine Daten bleiben bei dir - selbst gehostet'
    },
    {
      icon: Users,
      title: 'Kollaborativ',
      description: 'Multi-Auswahl, Versionshistorie und mehr'
    }
  ];

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Hero/Features */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 p-12 flex-col justify-between text-white">
        <div>
          <div className="flex items-center space-x-3 mb-8">
            <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
              <BarChart3 size={24} />
            </div>
            <h1 className="text-2xl font-bold">Dashboard Hub</h1>
          </div>
          
          <div className="max-w-md">
            <h2 className="text-4xl font-bold mb-4">
              Organisiere alles an einem Ort
            </h2>
            <p className="text-lg text-white/80 mb-12">
              Die moderne Plattform für deine Projekte, Notizen und Workflows. 
              Selbst gehostet, sicher und leistungsstark.
            </p>

            <div className="space-y-6">
              {features.map((feature, index) => (
                <div key={index} className="flex items-start space-x-4">
                  <div className="w-10 h-10 bg-white/10 backdrop-blur-sm rounded-lg flex items-center justify-center flex-shrink-0">
                    <feature.icon size={20} />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">{feature.title}</h3>
                    <p className="text-sm text-white/70">{feature.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="text-sm text-white/60">
          © 2025 Dashboard Hub. Self-hosted & Open Source.
        </div>
      </div>

      {/* Right Side - Auth Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-gray-50">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center mb-8">
            <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center">
              <BarChart3 size={24} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold ml-3">Dashboard Hub</h1>
          </div>

          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                {isLogin ? 'Willkommen zurück' : 'Konto erstellen'}
              </h2>
              <p className="text-gray-600">
                {isLogin
                  ? 'Melde dich an, um fortzufahren'
                  : 'Erstelle dein Konto und leg los'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <Label htmlFor="username" className="text-sm font-medium text-gray-700">
                  Benutzername
                </Label>
                <Input
                  id="username"
                  data-testid="auth-username-input"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="dein-benutzername"
                  required
                  className="mt-1.5"
                />
              </div>

              {!isLogin && (
                <div>
                  <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                    E-Mail (optional)
                  </Label>
                  <Input
                    id="email"
                    data-testid="auth-email-input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="deine.email@example.com"
                    className="mt-1.5"
                  />
                </div>
              )}

              <div>
                <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                  Passwort
                </Label>
                <div className="relative mt-1.5">
                  <Input
                    id="password"
                    data-testid="auth-password-input"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    data-testid="toggle-password-visibility"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                data-testid="auth-submit-button"
                disabled={loading}
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium py-2.5 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg"
              >
                {loading
                  ? 'Lädt...'
                  : isLogin
                  ? 'Anmelden'
                  : 'Registrieren'}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <button
                type="button"
                data-testid="toggle-auth-mode"
                onClick={() => setIsLogin(!isLogin)}
                className="text-sm text-indigo-600 hover:text-indigo-700 font-medium transition-colors"
              >
                {isLogin
                  ? 'Noch kein Konto? Registrieren'
                  : 'Bereits registriert? Anmelden'}
              </button>
            </div>
          </div>

          {/* Mobile Features */}
          <div className="lg:hidden mt-8 space-y-4">
            {features.map((feature, index) => (
              <div key={index} className="flex items-start space-x-3 text-sm">
                <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <feature.icon size={16} className="text-indigo-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{feature.title}</h3>
                  <p className="text-gray-600">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
