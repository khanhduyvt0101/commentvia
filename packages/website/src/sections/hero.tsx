import { ArrowRight, Check } from "lucide-react";
import authorAvatarUrl from "../assets/author-account-avatar.png";
import heroPreviewUrl from "../assets/hero-preview-board.png";
import type { WebsiteTranslation } from "../i18n";
import { signInUrl, signUpUrl } from "../site";

export function Hero({ t }: { t: WebsiteTranslation }) {
	return (
		<section className="hero-section" aria-labelledby="hero-title">
			<div className="hero-copy">
				<h1 id="hero-title">{t.hero.title}</h1>
				<p>{t.hero.body}</p>
				<div className="hero-actions-inline">
					<a className="button primary-button" href={signUpUrl}>
						{t.nav.getStarted}
						<ArrowRight size={17} />
					</a>
					<a className="button secondary-button" href={signInUrl}>
						{t.nav.signIn}
					</a>
				</div>
				<ul className="proof-list" aria-label="CommentVia benefits">
					{t.hero.proofs.map((proof) => (
						<li key={proof}>
							<Check size={17} />
							{proof}
						</li>
					))}
				</ul>
			</div>

			<div className="hero-preview" id="rules">
				<img
					src={heroPreviewUrl}
					alt="CommentVia rule builder and live Instagram DM preview"
				/>
				<span className="author-reply-overlay">
					<img src={authorAvatarUrl} alt="" />
					<span>
						<strong>{t.hero.replyAccount}</strong>
						{t.hero.replyText}
					</span>
				</span>
			</div>
		</section>
	);
}
