import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { signupSchema, type SignupInput } from '@studyflow/validation';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';

export function SignupPage() {
	const navigate = useNavigate();
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<SignupInput>({
		resolver: zodResolver(signupSchema),
	});

	const onSubmit = async (values: SignupInput) => {
		const { data, error } = await supabase.auth.signUp({
			email: values.email,
			password: values.password,
			options: { data: { name: values.name } },
		});
		if (error) {
			toast.error(error.message);
			return;
		}
		if (data.session) {
			toast.success('Account created!');
			navigate('/dashboard');
		} else {
			toast.success('Check your email to verify your account.');
			navigate('/login');
		}
	};

	return (
		<div className="flex min-h-screen items-center justify-center bg-gray-950 px-4">
			<Card className="w-full max-w-md p-7">
				<h1 className="mb-1 text-xl font-bold text-white">Create your StudyFlow account</h1>
				<p className="mb-6 text-xs text-gray-400">Sync your PSG Tech academics and daily habits</p>

				<form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
					<div>
						<label className="mb-1 block text-xs font-medium text-gray-300">Full Name</label>
						<Input placeholder="Aditya" {...register('name')} />
						{errors.name && <p className="mt-1 text-xs text-red-400">{errors.name.message}</p>}
					</div>
					<div>
						<label className="mb-1 block text-xs font-medium text-gray-300">Email</label>
						<Input type="email" placeholder="you@psgtech.ac.in" {...register('email')} />
						{errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
					</div>
					<div>
						<label className="mb-1 block text-xs font-medium text-gray-300">Password</label>
						<Input type="password" placeholder="Minimum 8 characters" {...register('password')} />
						{errors.password && (
							<p className="mt-1 text-xs text-red-400">{errors.password.message}</p>
						)}
					</div>
					<Button type="submit" className="w-full" disabled={isSubmitting}>
						{isSubmitting ? 'Creating account…' : 'Create account'}
					</Button>
				</form>

				<p className="mt-4 text-center text-xs text-gray-400">
					Already have an account?{' '}
					<Link to="/login" className="text-blue-400 hover:underline">
						Sign in
					</Link>
				</p>
			</Card>
		</div>
	);
}

