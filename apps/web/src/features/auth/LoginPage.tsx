import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { loginSchema, type LoginInput } from '@studyflow/validation';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';

export function LoginPage() {
	const navigate = useNavigate();
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<LoginInput>({
		resolver: zodResolver(loginSchema),
		defaultValues: { email: '', password: '', remember: true },
	});

	const onSubmit = async (values: LoginInput) => {
		const { error } = await supabase.auth.signInWithPassword({
			email: values.email,
			password: values.password,
		});
		if (error) {
			toast.error(error.message);
			return;
		}
		toast.success('Welcome back!');
		navigate('/dashboard');
	};

	return (
		<div className="flex min-h-screen items-center justify-center bg-gray-950 px-4">
			<Card className="w-full max-w-md p-7">
				<div className="mb-6 flex items-center gap-3">
					<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 font-black text-white">
						S
					</div>
					<div>
						<h1 className="text-xl font-bold text-white">StudyFlow</h1>
						<p className="text-xs text-gray-400">Academic Command Center</p>
					</div>
				</div>

				<form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
					<div>
						<label className="mb-1 block text-xs font-medium text-gray-300">Email</label>
						<Input type="email" placeholder="you@psgtech.ac.in" {...register('email')} />
						{errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
					</div>

					<div>
						<label className="mb-1 block text-xs font-medium text-gray-300">Password</label>
						<Input type="password" placeholder="••••••••" {...register('password')} />
						{errors.password && (
							<p className="mt-1 text-xs text-red-400">{errors.password.message}</p>
						)}
					</div>

					<div className="flex items-center justify-between text-xs">
						<Link to="/forgot-password" className="text-blue-400 hover:underline">
							Forgot password?
						</Link>
						<Link to="/signup" className="text-gray-400 hover:text-white">
							Create account
						</Link>
					</div>

					<Button type="submit" className="w-full" disabled={isSubmitting}>
						{isSubmitting ? 'Signing in…' : 'Sign in'}
					</Button>
				</form>
			</Card>
		</div>
	);
}

