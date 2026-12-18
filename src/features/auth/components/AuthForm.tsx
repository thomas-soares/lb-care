'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/Button/Button';
import { appRoutes } from '@/lib/routes';
import { createClient } from '@/lib/supabase/client';
import {
  loginSchema,
  signUpSchema,
  type LoginFormValues,
} from '../schemas/auth.schema';

interface AuthFormProps {
  mode: 'login' | 'signup';
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [successMessage, setSuccessMessage] = useState('');
  const supabase = createClient();
  const isSignUp = mode === 'signup';
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(isSignUp ? signUpSchema : loginSchema),
    defaultValues: isSignUp
      ? { fullName: '', email: '', password: '' }
      : { fullName: '', email: '', password: '' },
  });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: LoginFormValues) {
    setSuccessMessage('');
    if (!supabase) {
      form.setError('root', {
        type: 'configuration',
        message:
          'O acesso ainda não foi configurado. Peça ao responsável pelo app para conectar o Supabase.',
      });
      return;
    }

    if (isSignUp) {
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          data: { full_name: values.fullName },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${appRoutes.today}`,
        },
      });

      if (error) {
        form.setError('root', { type: 'server', message: error.message });
        return;
      }

      if (!data.session) {
        setSuccessMessage(
          'Conta criada. Confira seu e-mail para confirmar o acesso.',
        );
        return;
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (error) {
        form.setError('root', {
          type: 'server',
          message: 'Não foi possível entrar. Confira seu e-mail e senha.',
        });
        return;
      }
    }

    router.replace('/');
    router.refresh();
  }

  return (
    <form
      className="space-y-5"
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
    >
      {isSignUp && (
        <label
          className="block space-y-2 text-sm font-medium text-stone-700"
          htmlFor="fullName"
        >
          Seu nome
          <input
            autoComplete="name"
            id="fullName"
            {...form.register('fullName')}
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? 'fullName-error' : undefined}
            className="min-h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-base font-normal transition outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20 aria-invalid:border-rose-700"
          />
          {errors.fullName?.message && (
            <span
              className="block text-sm font-normal text-rose-800"
              id="fullName-error"
              role="alert"
            >
              {errors.fullName.message}
            </span>
          )}
        </label>
      )}

      <label
        className="block space-y-2 text-sm font-medium text-stone-700"
        htmlFor="email"
      >
        E-mail
        <input
          autoComplete="email"
          id="email"
          type="email"
          {...form.register('email')}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'email-error' : undefined}
          className="min-h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-base font-normal transition outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20 aria-invalid:border-rose-700"
        />
        {errors.email?.message && (
          <span
            className="block text-sm font-normal text-rose-800"
            id="email-error"
            role="alert"
          >
            {errors.email.message}
          </span>
        )}
      </label>

      <label
        className="block space-y-2 text-sm font-medium text-stone-700"
        htmlFor="password"
      >
        Senha
        <input
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          id="password"
          type="password"
          {...form.register('password')}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? 'password-error' : undefined}
          className="min-h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-base font-normal transition outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20 aria-invalid:border-rose-700"
        />
        {errors.password?.message && (
          <span
            className="block text-sm font-normal text-rose-800"
            id="password-error"
            role="alert"
          >
            {errors.password.message}
          </span>
        )}
      </label>

      {errors.root?.message && (
        <p
          className="rounded-xl bg-rose-50 p-3 text-sm text-rose-900"
          role="alert"
        >
          {errors.root.message}
        </p>
      )}
      {successMessage && (
        <p
          className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900"
          role="status"
        >
          {successMessage}
        </p>
      )}

      <Button
        className="w-full"
        isLoading={isSubmitting}
        size="lg"
        type="submit"
      >
        {isSignUp ? 'Criar conta' : 'Entrar'}
      </Button>

      <p className="text-center text-sm text-stone-600">
        {isSignUp ? 'Já tem acesso?' : 'Primeira vez por aqui?'}{' '}
        <Link
          className="font-semibold text-teal-800 underline-offset-4 hover:underline"
          href={isSignUp ? appRoutes.login : appRoutes.signUp}
        >
          {isSignUp ? 'Entrar' : 'Criar conta'}
        </Link>
      </p>
    </form>
  );
}
