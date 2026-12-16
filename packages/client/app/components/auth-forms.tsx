import { ArrowLeftIcon, Loader2 } from "lucide-react";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import {
	client,
	Field,
	inputClass,
	PasswordInput,
	SocialButtons,
	type SocialProvider,
	Submit,
	useAuthText,
	useFinish,
	useSubmit,
} from "@/components/auth-parts";
import { Input } from "@/components/ui/input";
import {
	type AuthUiKey,
	type AuthView,
	authPath,
	checkEmail,
	checkNewPassword,
	checkSignIn,
	checkSignUp,
	type FieldErrors,
	requestReset,
	resetTokenFrom,
	resetWithToken,
	signInWithEmail,
	signUpWithEmail,
} from "@/lib/auth-flow";

export type { SocialProvider };

function SignInForm({ redirectTo }: { redirectTo: string }) {
	const text = useAuthText();
	const finish = useFinish();
	const location = useLocation();
	const id = useId();
	const [values, setValues] = useState({ email: "", password: "" });
	const [errors, setErrors] = useState<FieldErrors<"email" | "password">>({});
	const { busy, run } = useSubmit();

	const submit = (event: FormEvent) => {
		event.preventDefault();
		const found = checkSignIn(values);
		setErrors(found);
		if (Object.keys(found).length) {
			return;
		}
		void run(async () =>
			finish(await signInWithEmail(client, values, redirectTo)),
		);
	};

	return (
		<form className="grid w-full gap-6" noValidate onSubmit={submit}>
			<Field
				error={errors.email && text(errors.email)}
				id={`${id}-email`}
				label={text("EMAIL")}
			>
				<Input
					aria-invalid={Boolean(errors.email)}
					autoComplete="email"
					className={inputClass}
					id={`${id}-email`}
					name="email"
					onChange={(event) =>
						setValues({ ...values, email: event.target.value })
					}
					placeholder={text("EMAIL_PLACEHOLDER")}
					type="email"
					value={values.email}
				/>
			</Field>
			<Field
				aside={
					<Link
						className="text-sm text-brand hover:underline"
						to={authPath("forgot-password", location.search)}
					>
						{text("FORGOT_PASSWORD_LINK")}
					</Link>
				}
				error={errors.password && text(errors.password)}
				id={`${id}-password`}
				label={text("PASSWORD")}
			>
				<PasswordInput
					autoComplete="current-password"
					id={`${id}-password`}
					invalid={Boolean(errors.password)}
					onChange={(password) => setValues({ ...values, password })}
					placeholder={text("PASSWORD_PLACEHOLDER")}
					value={values.password}
				/>
			</Field>
			<Submit busy={busy}>{text("SIGN_IN_ACTION")}</Submit>
		</form>
	);
}

function SignUpForm({ redirectTo }: { redirectTo: string }) {
	const text = useAuthText();
	const finish = useFinish();
	const id = useId();
	const [values, setValues] = useState({ name: "", email: "", password: "" });
	const [errors, setErrors] = useState<
		FieldErrors<"name" | "email" | "password">
	>({});
	const { busy, run } = useSubmit();

	const submit = (event: FormEvent) => {
		event.preventDefault();
		const found = checkSignUp(values);
		setErrors(found);
		if (Object.keys(found).length) {
			return;
		}
		void run(async () =>
			finish(
				await signUpWithEmail(
					client,
					values,
					redirectTo,
					window.location.origin,
				),
			),
		);
	};

	return (
		<form className="grid w-full gap-6" noValidate onSubmit={submit}>
			<Field
				error={errors.name && `${text("NAME")} ${text(errors.name)}`}
				id={`${id}-name`}
				label={text("NAME")}
			>
				<Input
					aria-invalid={Boolean(errors.name)}
					autoComplete="name"
					className={inputClass}
					id={`${id}-name`}
					name="name"
					onChange={(event) =>
						setValues({ ...values, name: event.target.value })
					}
					placeholder={text("NAME_PLACEHOLDER")}
					value={values.name}
				/>
			</Field>
			<Field
				error={errors.email && text(errors.email)}
				id={`${id}-email`}
				label={text("EMAIL")}
			>
				<Input
					aria-invalid={Boolean(errors.email)}
					autoComplete="email"
					className={inputClass}
					id={`${id}-email`}
					name="email"
					onChange={(event) =>
						setValues({ ...values, email: event.target.value })
					}
					placeholder={text("EMAIL_PLACEHOLDER")}
					type="email"
					value={values.email}
				/>
			</Field>
			<Field
				error={errors.password && text(errors.password)}
				id={`${id}-password`}
				label={text("PASSWORD")}
			>
				<PasswordInput
					autoComplete="new-password"
					id={`${id}-password`}
					invalid={Boolean(errors.password)}
					onChange={(password) => setValues({ ...values, password })}
					placeholder={text("PASSWORD_PLACEHOLDER")}
					toggle
					value={values.password}
				/>
			</Field>
			<Submit busy={busy}>{text("SIGN_UP_ACTION")}</Submit>
		</form>
	);
}

function ForgotPasswordForm() {
	const text = useAuthText();
	const finish = useFinish();
	const id = useId();
	const [email, setEmail] = useState("");
	const [error, setError] = useState<AuthUiKey>();
	const { busy, run } = useSubmit();

	const submit = (event: FormEvent) => {
		event.preventDefault();
		const found = checkEmail(email);
		setError(found);
		if (found) {
			return;
		}
		void run(async () =>
			finish(await requestReset(client, email, window.location.origin)),
		);
	};

	return (
		<form className="grid w-full gap-6" noValidate onSubmit={submit}>
			<Field
				error={error && text(error)}
				id={`${id}-email`}
				label={text("EMAIL")}
			>
				<Input
					aria-invalid={Boolean(error)}
					autoComplete="email"
					className={inputClass}
					id={`${id}-email`}
					name="email"
					onChange={(event) => setEmail(event.target.value)}
					placeholder={text("EMAIL_PLACEHOLDER")}
					type="email"
					value={email}
				/>
			</Field>
			<Submit busy={busy}>{text("FORGOT_PASSWORD_ACTION")}</Submit>
		</form>
	);
}

function ResetPasswordForm() {
	const text = useAuthText();
	const finish = useFinish();
	const navigate = useNavigate();
	const location = useLocation();
	const id = useId();
	const token = resetTokenFrom(location.search);
	const [password, setPassword] = useState("");
	const [error, setError] = useState<AuthUiKey>();
	const { busy, run } = useSubmit();
	const checked = useRef(false);

	useEffect(() => {
		if (checked.current || token) {
			return;
		}
		checked.current = true;
		toast.error(text("INVALID_TOKEN"));
		void navigate(authPath("sign-in"), { replace: true });
	}, [navigate, text, token]);

	const submit = (event: FormEvent) => {
		event.preventDefault();
		const found = checkNewPassword(password);
		setError(found);
		if (found || !token) {
			return;
		}
		void run(async () => finish(await resetWithToken(client, password, token)));
	};

	return (
		<form className="grid w-full gap-6" noValidate onSubmit={submit}>
			<Field
				error={error && text(error)}
				id={`${id}-password`}
				label={text("NEW_PASSWORD")}
			>
				<PasswordInput
					autoComplete="new-password"
					id={`${id}-password`}
					invalid={Boolean(error)}
					onChange={setPassword}
					placeholder={text("NEW_PASSWORD_PLACEHOLDER")}
					value={password}
				/>
			</Field>
			<Submit busy={busy}>{text("RESET_PASSWORD_ACTION")}</Submit>
		</form>
	);
}

function SignOutView() {
	const navigate = useNavigate();
	const started = useRef(false);
	useEffect(() => {
		if (started.current) {
			return;
		}
		started.current = true;
		void client
			.signOut()
			.catch(() => undefined)
			.finally(() => navigate(authPath("sign-in"), { replace: true }));
	}, [navigate]);
	return <Loader2 className="mx-auto animate-spin text-ink-muted" />;
}

const titles: Record<Exclude<AuthView, "sign-out">, AuthUiKey> = {
	"forgot-password": "FORGOT_PASSWORD",
	"reset-password": "RESET_PASSWORD",
	"sign-in": "SIGN_IN",
	"sign-up": "SIGN_UP",
};

/** The auth card: title, the view's form, social sign-in on sign-in/up, and the footer link between views. */
export function AuthCard({
	view,
	redirectTo,
	socialProviders,
	scopesFor,
}: {
	view: AuthView;
	redirectTo: string;
	socialProviders: SocialProvider[];
	scopesFor: (provider: SocialProvider) => string[];
}) {
	const text = useAuthText();
	const location = useLocation();
	const cardClass =
		"grid w-full max-w-sm gap-6 rounded-[20px] bg-raised p-6 text-ink shadow-[0_1px_0_rgb(20_18_24/.04),0_18px_40px_-18px_rgb(20_18_24/.18)] dark:border dark:border-line dark:shadow-none";

	if (view === "sign-out") {
		return (
			<div className={cardClass}>
				<SignOutView />
			</div>
		);
	}

	const showSocial =
		socialProviders.length > 0 && (view === "sign-in" || view === "sign-up");

	return (
		<div className={cardClass}>
			<div className="grid gap-1.5">
				<h2 className="text-2xl font-[720] tracking-[-0.025em] text-ink">
					{text(titles[view])}
				</h2>
				<p className="text-sm text-ink-muted">
					{text(`${titles[view]}_DESCRIPTION` as AuthUiKey)}
				</p>
			</div>
			<div className="grid gap-6">
				{view === "sign-in" ? <SignInForm redirectTo={redirectTo} /> : null}
				{view === "sign-up" ? <SignUpForm redirectTo={redirectTo} /> : null}
				{view === "forgot-password" ? <ForgotPasswordForm /> : null}
				{view === "reset-password" ? <ResetPasswordForm /> : null}
				{showSocial ? (
					<SocialButtons
						providers={socialProviders}
						redirectTo={redirectTo}
						scopesFor={scopesFor}
					/>
				) : null}
			</div>
			<p className="flex items-center justify-center gap-1.5 text-sm text-ink-muted">
				{view === "sign-in" ? text("DONT_HAVE_AN_ACCOUNT") : null}
				{view === "sign-up" ? text("ALREADY_HAVE_AN_ACCOUNT") : null}
				{view === "forgot-password" || view === "reset-password" ? (
					<ArrowLeftIcon className="size-3 rtl:rotate-180" />
				) : null}
				<Link
					className="text-brand underline"
					to={authPath(
						view === "sign-in" ? "sign-up" : "sign-in",
						location.search,
					)}
				>
					{view === "sign-in"
						? text("SIGN_UP")
						: view === "sign-up"
							? text("SIGN_IN")
							: text("GO_BACK")}
				</Link>
			</p>
		</div>
	);
}
