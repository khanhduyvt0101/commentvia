import { authClient } from "@commentvia/api-client/auth";
import { EyeIcon, EyeOffIcon, Loader2 } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import en from "@/locales/en/translation.json";
import {
	type AuthPageClient,
	type AuthUiKey,
	authErrorMessage,
	type FlowOutcome,
} from "@/lib/auth-flow";
import { dynKey } from "@/lib/i18n-keys";
import { cn } from "@/lib/utils";

/** Shared pieces of the auth forms (`auth-forms.tsx`): the client slice, field, password and submit controls. */
// better-auth 1.7's client type is wider than the slice the pages use; the flow functions take the slice.
export const client = authClient as unknown as AuthPageClient;
export const knownCodes = new Set(Object.keys(en.authUi));

export const inputClass =
	"h-11 rounded-[12px] border-line bg-paper px-3 text-base shadow-sm md:text-sm";
export const primaryClass =
	"h-11 w-full rounded-[12px] bg-brand-fill text-[15px] font-semibold text-on-accent hover:bg-brand-fill/90";

export type SocialProvider = "google" | "facebook";

export const useAuthText = () => {
	const { t } = useTranslation();
	return (key: AuthUiKey) => t(dynKey(`authUi.${key}`));
};

export const useFinish = () => {
	const navigate = useNavigate();
	const text = useAuthText();
	return (outcome: FlowOutcome) => {
		if (!outcome.ok) {
			toast.error(authErrorMessage(outcome.error, text, knownCodes));
			return;
		}
		if (outcome.notice) {
			toast.success(text(outcome.notice));
		}
		void navigate(outcome.next, { replace: true });
	};
};

export function Field({
	label,
	error,
	aside,
	children,
	id,
}: {
	label: string;
	error?: string;
	aside?: ReactNode;
	children: ReactNode;
	id: string;
}) {
	return (
		<div className="grid gap-2">
			<div className="flex items-center justify-between">
				<Label htmlFor={id}>{label}</Label>
				{aside}
			</div>
			{children}
			{error ? (
				<p
					className="text-[0.8rem] font-medium text-destructive"
					id={`${id}-error`}
				>
					{error}
				</p>
			) : null}
		</div>
	);
}

export function PasswordInput({
	id,
	value,
	onChange,
	placeholder,
	autoComplete,
	toggle,
	invalid,
}: {
	id: string;
	value: string;
	onChange: (value: string) => void;
	placeholder: string;
	autoComplete: string;
	toggle?: boolean;
	invalid: boolean;
}) {
	const [visible, setVisible] = useState(false);
	return (
		<div className="relative">
			<Input
				aria-describedby={invalid ? `${id}-error` : undefined}
				aria-invalid={invalid}
				autoComplete={autoComplete}
				className={cn(inputClass, toggle && "pe-10")}
				id={id}
				name={id}
				onChange={(event) => onChange(event.target.value)}
				placeholder={placeholder}
				type={visible ? "text" : "password"}
				value={value}
			/>
			{toggle ? (
				<button
					aria-label={visible ? "Hide password" : "Show password"}
					className="absolute inset-y-0 end-0 flex w-10 items-center justify-center text-ink-muted"
					onClick={() => setVisible((shown) => !shown)}
					type="button"
				>
					{visible ? (
						<EyeIcon className="size-4" />
					) : (
						<EyeOffIcon className="size-4" />
					)}
				</button>
			) : null}
		</div>
	);
}

export function Submit({
	busy,
	children,
}: {
	busy: boolean;
	children: ReactNode;
}) {
	return (
		<Button className={primaryClass} disabled={busy} type="submit">
			{busy ? <Loader2 className="animate-spin" /> : children}
		</Button>
	);
}

/** Runs a submit once at a time and always clears the busy state, even when the request throws. */
export const useSubmit = () => {
	const [busy, setBusy] = useState(false);
	const text = useAuthText();
	const run = async (work: () => Promise<void>) => {
		if (busy) {
			return;
		}
		setBusy(true);
		try {
			await work();
		} catch {
			toast.error(text("REQUEST_FAILED"));
		} finally {
			setBusy(false);
		}
	};
	return { busy, run };
};

const GoogleIcon = () => (
	<svg aria-hidden className="size-4" viewBox="0 0 24 24">
		<path
			d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3Z"
			fill="#4285F4"
		/>
		<path
			d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22Z"
			fill="#34A853"
		/>
		<path
			d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2L6.4 14Z"
			fill="#FBBC05"
		/>
		<path
			d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.7 9.4 6 12 6Z"
			fill="#EA4335"
		/>
	</svg>
);

const FacebookIcon = () => (
	<svg aria-hidden className="size-4" viewBox="0 0 24 24">
		<path
			d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12Z"
			fill="#1877F2"
		/>
	</svg>
);

const providerMeta = {
	facebook: { label: "Facebook", Icon: FacebookIcon },
	google: { label: "Google", Icon: GoogleIcon },
} as const;

export function SocialButtons({
	providers,
	scopesFor,
	redirectTo,
}: {
	providers: SocialProvider[];
	scopesFor: (provider: SocialProvider) => string[];
	redirectTo: string;
}) {
	const text = useAuthText();
	const { busy, run } = useSubmit();
	return (
		<>
			<div className="flex items-center gap-2">
				<Separator className="w-auto! grow" />
				<span className="shrink-0 text-sm text-ink-muted">
					{text("OR_CONTINUE_WITH")}
				</span>
				<Separator className="w-auto! grow" />
			</div>
			<div className="flex w-full flex-col gap-4">
				{providers.map((provider) => {
					const { label, Icon } = providerMeta[provider];
					return (
						<Button
							className="h-11 w-full rounded-[12px]"
							disabled={busy}
							key={provider}
							onClick={() =>
								run(async () => {
									const { error } = await client.signIn.social({
										callbackURL: `${window.location.origin}${redirectTo}`,
										provider,
										scopes: scopesFor(provider),
									});
									if (error) {
										toast.error(authErrorMessage(error, text, knownCodes));
									}
								})
							}
							type="button"
							variant="outline"
						>
							<Icon />
							{text("SIGN_IN_WITH")} {label}
						</Button>
					);
				})}
			</div>
		</>
	);
}
