/**
 * Opens the upgrade sheet (design-spec §5.7) from anywhere in the signed-in shell: `useUpgrade()(moment)`.
 * Outside the shell (no provider) it falls back to the `/plan` route, which opens the same sheet over Home.
 */
import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useMemo,
	useState,
} from "react";
import { useNavigate } from "react-router";
import type { UpgradeMoment } from "./plan-sheet";

export type UpgradeState = {
	open: boolean;
	moment: UpgradeMoment;
	/** Back from checkout (`/plan?checkout=done`): the sheet polls the plan instead of showing the toggle. */
	returning: boolean;
};

type UpgradeContextValue = {
	state: UpgradeState;
	openUpgrade: (
		moment: UpgradeMoment,
		options?: { returning?: boolean },
	) => void;
	close: () => void;
};

const UpgradeContext = createContext<UpgradeContextValue | null>(null);

export function UpgradeProvider({
	children,
	onClose,
}: {
	children: ReactNode;
	onClose?: () => void;
}) {
	const [state, setState] = useState<UpgradeState>({
		open: false,
		moment: "plan",
		returning: false,
	});
	const openUpgrade = useCallback(
		(moment: UpgradeMoment, options?: { returning?: boolean }) =>
			setState({ open: true, moment, returning: Boolean(options?.returning) }),
		[],
	);
	const close = useCallback(() => {
		setState((old) => ({ ...old, open: false }));
		onClose?.();
	}, [onClose]);
	const value = useMemo(
		() => ({ state, openUpgrade, close }),
		[state, openUpgrade, close],
	);
	return <UpgradeContext value={value}>{children}</UpgradeContext>;
}

export const useUpgradeState = () => useContext(UpgradeContext);

/** `open(moment)` for a paywall moment. */
export const useUpgrade = (): ((moment: UpgradeMoment) => void) => {
	const context = useContext(UpgradeContext);
	const navigate = useNavigate();
	return useCallback(
		(moment: UpgradeMoment) => {
			if (context) context.openUpgrade(moment);
			else void navigate(`/plan?moment=${moment}`);
		},
		[context, navigate],
	);
};
