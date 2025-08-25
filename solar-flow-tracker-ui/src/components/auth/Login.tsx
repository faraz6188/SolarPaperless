
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { LogIn, Sun, AlertCircle } from 'lucide-react';

interface LoginProps {
  onLogin: (user: string, password: string) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // Simulate authentication delay
    setTimeout(() => {
      const validUsers = [
        { email: 'admin@gmail.com', password: 'admin123' },
        { email: 'demo1@gmail.com', password: 'demo123' },
        { email: 'demo2@gmail.com', password: 'demo123' },
        { email: 'demo3@gmail.com', password: 'demo123' },
        { email: 'demo4@gmail.com', password: 'demo123' },
        { email: 'demo5@gmail.com', password: 'demo123' },
      ];
      const found = validUsers.find(u => u.email === email && u.password === password);
      if (found) {
        localStorage.setItem('username', email.trim().toLowerCase());
        localStorage.setItem('userEmail', email);
        localStorage.setItem('isAuthenticated', 'true');
        onLogin(email, password);
      } else {
        setError('Invalid credentials. Please use one of the demo accounts below.');
      }
      setIsLoading(false);
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[color:var(--primary-light)] via-white to-[color:var(--primary-extra-light)] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo/Header */}
        <div className="text-center mb-8">
          <img src="/logo.jpg" alt="Crossroads Solar Logo" className="h-14 w-auto mx-auto mb-2 rounded shadow" style={{background:'#fff',padding:'2px'}} />
          <h1 className="text-3xl font-bold mb-2" style={{color:'#00111a'}}>Crossroads Solar</h1>
          <p className="text-[color:var(--accent)]">Paperless Production Tracking System</p>
        </div>

        <Card className="shadow-2xl border-0 bg-white/80 backdrop-blur">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-2xl font-bold" style={{color:'#00111a'}}>Welcome Back</CardTitle>
            <CardDescription className="text-[color:var(--accent)]">
              Sign in to access your production dashboard
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <Alert variant="destructive" className="bg-red-50 border-red-200">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="email" className="font-medium" style={{color:'#00111a'}}>Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="bg-white border-[color:var(--border-primary)] focus:border-[color:var(--border-secondary)] focus:ring-[color:var(--border-primary)] h-12"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password" className="font-medium" style={{color:'#00111a'}}>Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="bg-white border-[color:var(--border-primary)] focus:border-[color:var(--border-secondary)] focus:ring-[color:var(--border-primary)] h-12"
                />
              </div>
              
              <Button 
                type="submit" 
                className="w-full h-12 bg-gradient-to-r from-[color:var(--primary)] to-[color:var(--secondary)] hover:from-[color:var(--secondary)] hover:to-[color:var(--primary-dark)] text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Signing in...
                  </div>
                ) : (
                  <div className="flex items-center">
                    <LogIn className="h-5 w-5 mr-2" />
                    Sign In
                  </div>
                )}
              </Button>
            </form>
            
            <div className="mt-6 p-4 bg-[color:var(--primary-extra-light)] rounded-lg border border-[color:var(--border-primary)]">
              <p className="text-sm text-[color:var(--accent)] text-center font-medium">Demo Credentials</p>
              <div className="text-xs text-[color:var(--secondary-light)] text-center mt-1 space-y-1">
                <div>Email: admin@gmail.com | Password: admin123</div>
                <div>Email: demo1@gmail.com | Password: demo123</div>
                <div>Email: demo2@gmail.com | Password: demo123</div>
                <div>Email: demo3@gmail.com | Password: demo123</div>
                <div>Email: demo4@gmail.com | Password: demo123</div>
                <div>Email: demo5@gmail.com | Password: demo123</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Login;
