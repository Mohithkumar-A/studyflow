import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { forgotPasswordSchema } from '@studyflow/validation';
import type { z } from 'zod';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';

type ForgotInput = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordPage() {
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<ForgotInput>({
		resolver: zodResolver(forgotPasswordSchema),
	});

	const onSubmit = async (values: ForgotInput) => {
		const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
			redirectTo: `${window.location.origin}/login`,
		});
		if (error) {
			toast.error(error.message);
			return;
		}
		toast.success('Password reset instructions sent if the account exists.');
	};

	return (
		<div className="flex min-h-screen items-center justify-center bg-gray-950 px-4">
			<Card className="w-full max-w-md p-7">
				<h1 className="mb-1 text-xl font-bold text-white">Reset Password</h1>
				<p className="mb-6 text-xs text-gray-400">
					Enter your registered email to receive a Supabase reset link
				</p>
				<form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
					<div>
						<label className="mb-1 block text-xs font-medium text-gray-300">Email</label>
						<Input type="email" placeholder="you@psgtech.ac.in" {...register('email')} />
						{errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
					</div>
					<Button type="submit" className="w-full" disabled={isSubmitting}>
						{isSubmitting ? 'Sending…' : 'Send Reset Link'}
					</Button>
				</form>
				<p className="mt-4 text-center text-xs text-gray-400">
					<Link to="/login" className="text-blue-400 hover:underline">
						Back to Sign in
					</Link>
				</p>
			</Card>
		</div>
	);
}

