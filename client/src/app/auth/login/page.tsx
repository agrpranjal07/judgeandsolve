"use client";

import { Eye, EyeOff } from "lucide-react";
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { z } from 'zod';
import api from '@/_services/api';
import { AuthDomain } from '@/_domain/AuthDomain';
import { useErrorHandler } from '@/_hooks/useErrorHandler';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/_components/ui/card';
import { Input } from '@/_components/ui/input';
import { Button } from '@/_components/ui/button';
import { Label } from '@/_components/ui/label';
import { Separator } from "@/_components/ui/separator";
import SocialAuthButton from '@/_components/SocialAuthButton';
import { useToast } from '@/_hooks/use-toast';
import useFormValidation from '@/_hooks/useFormValidation';
import { useAuth } from '@/_hooks/useAuth';
import { useAuthContext } from '@/_components/AuthProvider';
import AuthLoader from '@/_components/AuthLoader';
import { useState, useEffect } from "react";

const LoginPage = () => {
  const router = useRouter();
  const { toast } = useToast();
  const { handleError } = useErrorHandler();
  const { setAccessToken, setUser, accessToken, user } = useAuth();
  const { isInitialized, isLoading: authLoading } = useAuthContext();
  const [showPassword, setShowPassword] = useState(false);
  const [isOAuthProcessing, setIsOAuthProcessing] = useState(false);

  // Get redirect path using AuthDomain
  const getRedirectPath = () => {
    const urlParams = new URLSearchParams(window.location.search);
    const urlRedirect = urlParams.get('redirect');
    
    if (urlRedirect) {
      return urlRedirect.startsWith('/auth/') ? '/' : urlRedirect;
    }
    
    return AuthDomain.getRedirectPath();
  };

  const loginSchema = z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters long'),
  });

  const initialFormData = {
    email: '',
    password: '',
  };

  const {
    formData,
    handleChange,
    handleSubmit,
    isLoading,
    validationErrors,
  } = useFormValidation(initialFormData, loginSchema);

  // Redirect if already authenticated
  useEffect(() => {
    if (isInitialized && !authLoading && accessToken && user) {
      // Get redirect path and clean up
      const redirectPath = getRedirectPath();
      sessionStorage.removeItem('redirectAfterLogin');
      
      // Navigate to the redirect path
      router.push(redirectPath);
    }
  }, [isInitialized, authLoading, accessToken, user, router]);

  useEffect(() => {
    const completeOAuthLogin = async () => {
      if (!isInitialized || authLoading || accessToken || user) {
        return;
      }

      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('oauth') !== 'success') {
        return;
      }

      setIsOAuthProcessing(true);
      try {
        const refreshResponse = await api.post('/auth/refresh', {}, { withCredentials: true });
        const refreshedAccessToken =
          refreshResponse.data?.data?.accessToken || refreshResponse.data?.accessToken;

        if (!refreshedAccessToken) {
          throw new Error('OAuth refresh did not return an access token');
        }

        setAccessToken(refreshedAccessToken);

        const profileResponse = await api.get('/auth/me');
        const userProfile = profileResponse.data?.data;
        if (userProfile) {
          setUser(userProfile);
        }

        const redirectPath = getRedirectPath();
        AuthDomain.clearRedirectPath();
        router.push(redirectPath);
      } catch (error: unknown) {
        handleError(error, 'OAuth Login');
      } finally {
        setIsOAuthProcessing(false);
      }
    };

    completeOAuthLogin();
  }, [isInitialized, authLoading, accessToken, user, setAccessToken, setUser, router, handleError]);

  // Show loading while auth is initializing
  if (!isInitialized || authLoading || isOAuthProcessing) {
    return <AuthLoader />;
  }

  // Don't show login page if already authenticated
  if (accessToken && user) {
    return <AuthLoader />;
  }

  const onSubmit = async (data: z.infer<typeof loginSchema>) => {
    try {
      const loginResponse = await api.post('/auth/login', data);
      const { accessToken } = loginResponse.data.data;
      setAccessToken(accessToken);

      const { data:{data: userProfile} } = await api.get('/auth/me');
      setUser(userProfile);

      toast({
        title: 'Login Successful',
        description: 'Welcome back!',
        variant: 'default',
      });

      // Get redirect path and clean up
      const redirectPath = getRedirectPath();
      AuthDomain.clearRedirectPath();
      
      // Navigate to the redirect path
      router.push(redirectPath);
    } catch (error: unknown) {
      handleError(error, 'Login');
    }
  };

  const handleGoogleSignIn = async () => {
    const googleOAuthUrl = process.env.NEXT_PUBLIC_GOOGLE_OAUTH_URL;
    if (googleOAuthUrl) {
      window.location.href = googleOAuthUrl;
    }
  };

  const handleGithubSignIn = async () => {
    const githubOAuthUrl = process.env.NEXT_PUBLIC_GITHUB_OAUTH_URL;
    if (githubOAuthUrl) {
      window.location.href = githubOAuthUrl;
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted/30 p-4">
      <Card className="w-full max-w-md shadow-lg border-border">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">Sign in to your account</CardTitle>
          <CardDescription className="text-center">
            Enter your email and password to sign in
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-4">
            <SocialAuthButton provider="github" onClick={handleGithubSignIn} disabled={isLoading} />
            <SocialAuthButton provider="google" onClick={handleGoogleSignIn} disabled={isLoading} />
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <Separator className="w-full" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="name@example.com"
                required
                value={formData.email}
                onChange={handleChange}
                disabled={isLoading}
              />
              {validationErrors?.find(error => error.path[0] === 'email') && (
                <p className="text-red-500 text-sm mt-1">
                  {validationErrors.find(error => error.path[0] === 'email')?.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              {validationErrors?.find(error => error.path[0] === 'password') && (
                <p className="text-red-500 text-sm mt-1">
                  {validationErrors.find(error => error.path[0] === 'password')?.message}
                </p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Logging in...' : 'Login'}
            </Button>
          </form>
        </CardContent>
        <CardFooter>
          <p className="text-center text-sm text-muted-foreground mt-2 w-full">
            Don&apos;t have an account?{' '}
            <Link href="/auth/signup" className="font-medium text-primary hover:underline">
              Sign up
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
};

export default LoginPage;
