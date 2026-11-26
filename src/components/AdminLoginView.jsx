import React, { useState } from 'react';
import {
  ShieldAlert,
  User,
  Lock,
  LogIn,
  AlertCircle,
  Loader2,
  ArrowLeft,
} from 'lucide-react';
import { api } from '../services/api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from '@/components/ui/sonner';

export default function AdminLoginView({ onLoginSuccess }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await api.login(username, password);
      if (!res.is_superadmin) {
        throw new Error('This console is restricted to Service Provider Platform Administrators.');
      }
      toast.success('Platform Administrator authenticated');
      onLoginSuccess(res);
    } catch (err) {
      const msg = err.message || 'Authentication failed. Please check administrator credentials.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="inline-flex items-center justify-center h-11 w-11 rounded-lg bg-muted border border-border">
            <ShieldAlert className="h-5 w-5 text-foreground" />
          </div>
          <Badge variant="secondary">Platform Operator</Badge>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Operator Console
          </h1>
          <p className="text-xs text-muted-foreground">
            Central endpoint provisioning &amp; tenant management
          </p>
        </div>

        {/* Auth Card */}
        <Card className="p-6 gap-5">
          <CardHeader className="p-0">
            <CardTitle className="text-base">Sign in as Operator</CardTitle>
            <CardDescription>
              Enter your administrator credentials to manage hotel tenants.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-0">
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="admin-username">Operator Username</Label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <Input
                    id="admin-username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="admin"
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="admin-password">Master Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <Input
                    id="admin-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-9"
                  />
                </div>
              </div>

              <Button type="submit" disabled={loading} className="w-full">
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4" />
                )}
                <span>{loading ? 'Authenticating...' : 'Sign In as Operator'}</span>
              </Button>
            </form>
          </CardContent>

          <CardFooter className="p-0 pt-4 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <a
              href="/"
              className="hover:text-foreground flex items-center gap-1 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Hotel Owners Portal</span>
            </a>
            <span>SHMS Core</span>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
