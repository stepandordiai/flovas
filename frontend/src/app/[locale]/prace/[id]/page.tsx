import { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { notFound } from "next/navigation";
import { getVacancies, getVacancyById } from "@/services/vacancies";
import Breadcrumbs from "@/components/common/Breadcrumbs/Breadcrumbs";
import Image from "next/image";
import CopyBtn from "@/components/CopyBtn/CopyBtn";
import VacancyPageClient from "./VacancyPageClient";
import getUpdatedDate from "@/utils/getUpdatedDate";
import ClockIcon from "@/components/icons/ClockIcon";
import ContactUsForm from "@/components/ContactUsForm/ContactUsForm";
import { BASE_URL } from "@/lib/constants";
import "./VacancyPage.scss";

// TODO: LEARN THIS
export const revalidate = 3600;

const PAGE = "prace";

export async function generateStaticParams() {
	const { data: vacancies, error } = await getVacancies();

	if (!vacancies || error) return [];

	return routing.locales.flatMap((locale) =>
		vacancies.map((vacancy) => ({
			locale,
			id: vacancy.id,
		})),
	);
}

export async function generateMetadata({
	params,
}: {
	params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
	const { locale, id } = await params;

	const { data: vacancy, error } = await getVacancyById(id);

	if (!vacancy || error) {
		return {
			title: "Вакансія не знайдена",
			// TODO: learn this
			robots: { index: false, follow: false },
		};
	}

	const languages = Object.fromEntries(
		routing.locales.map((l) => [l, `/${l}/${PAGE}/${id}`]),
	);

	return {
		title: vacancy.meta_title,
		description: vacancy.meta_description,

		alternates: {
			canonical: `/${locale}/${PAGE}/${id}`,
			languages: {
				...languages,
				"x-default": `/${routing.defaultLocale}/${PAGE}/${id}`,
			},
		},

		// TODO: learn this
		openGraph: {
			title: vacancy.meta_title,
			description: vacancy.meta_description,
			url: `/${locale}/${PAGE}/${id}`,
			type: "website",
			images: [
				{
					url: vacancy.img || "/flovas-og-c.png",
					width: 630,
					height: 630,
					alt: vacancy.title,
				},
			],
		},
	};
}

type VacancyPageProps = {
	params: Promise<{ id: string; locale: string }>;
};

export default async function VacancyPage({ params }: VacancyPageProps) {
	const { id, locale } = await params;

	// TODO: LEARN THIS
	setRequestLocale(locale);

	const t = await getTranslations({ locale });

	const { data: vacancy, error } = await getVacancyById(id);

	if (error || !vacancy) return notFound();

	// validThrough — Google strongly recommends it
	const validThrough = new Date(vacancy.updated_at);
	validThrough.setDate(validThrough.getDate() + 60);

	// TODO: learn this
	const jsonLd = {
		"@context": "https://schema.org",
		"@type": "JobPosting",
		title: vacancy.title,
		description: [
			vacancy.description,
			vacancy.benefits?.length
				? `Що ми пропонуємо: ${vacancy.benefits.join(", ")}`
				: "",
			vacancy.responsibilities?.length
				? `Обов'язки: ${vacancy.responsibilities.join(", ")}`
				: "",
			vacancy.requirements?.length
				? `Вимоги: ${vacancy.requirements.join(", ")}`
				: "",
		]
			.filter(Boolean)
			.join(". "),
		datePosted: vacancy.updated_at,
		validThrough: validThrough.toISOString(),
		employmentType: "FULL_TIME", // PART_TIME, CONTRACTOR, TEMPORARY, INTERN
		hiringOrganization: {
			"@type": "Organization",
			"@id": `${BASE_URL}/#organization`,
			name: "flovas",
			sameAs: BASE_URL,
		},
		jobLocation: {
			"@type": "Place",
			address: {
				"@type": "PostalAddress",
				addressCountry: "CZ",
				addressLocality: vacancy.place,
			},
		},
		baseSalary: {
			"@type": "MonetaryAmount",
			currency: "CZK",
			value: {
				"@type": "QuantitativeValue",
				value: vacancy.salary,
				unitText: "HOUR",
			},
		},
	};

	return (
		<>
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{
					__html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
				}}
			/>
			<main className="main vacancy-page">
				<Breadcrumbs
					links={[
						{ label: t("vacancies_title"), href: "/prace" },
						{ label: vacancy.title },
					]}
				/>
				<div className="vacancy-page__details">
					{vacancy.img ? (
						<Image
							className="vacancy-page__img"
							src={vacancy.img}
							// TODO: ?
							width={500}
							height={500}
							alt={vacancy.image_alt}
							priority
							// TODO: LEARN THIS
							unoptimized
						/>
					) : (
						<div className="vacancy-page__no-img"></div>
					)}
					<div
						style={{
							display: "flex",
							flexDirection: "column",
							rowGap: 10,
						}}
					>
						<div
							style={{
								display: "flex",
								justifyContent: "space-between",
								flexWrap: "wrap",
								gap: 10,
							}}
						>
							<p
								style={{
									display: "flex",
									justifyContent: "center",
									alignItems: "center",
									gap: "5px",
								}}
							>
								<ClockIcon />{" "}
								<span>
									{t("vacancy.updated")} {getUpdatedDate(vacancy.updated_at)}
								</span>
							</p>
							<VacancyPageClient />
						</div>
						<h1 className="vacancy__title">{vacancy.title}</h1>

						<p className="vacancy-page__details-title">
							{t("vacancy.workLocation")}: {vacancy.place}
						</p>
						{vacancy.address && (
							<div>
								<span className="vacancy-page__details-title">
									{t("vacancy.address")}:{" "}
								</span>
								<a href={vacancy.address_url} target="_blank">
									{vacancy.address}
								</a>{" "}
								<CopyBtn value={vacancy.address} label={t("copy")} />
							</div>
						)}
						<p className="vacancy-page__details-title">
							{t("vacancy.salary")}: {vacancy.salary} Kč/год
						</p>
						{vacancy.description && (
							<>
								<p className="vacancy-page__details-title">
									{t("vacancy.description")}:
								</p>
								<p style={{ whiteSpace: "pre-wrap" }}>{vacancy.description}</p>
							</>
						)}

						<p className="vacancy-page__details-title">
							{t("vacancy.whatWeOffer")}:
						</p>
						<ul className="vacancy-page-list">
							{vacancy.benefits.map((el, i) => {
								return <li key={i}>{el}</li>;
							})}
						</ul>
						{vacancy.responsibilities &&
							vacancy.responsibilities.length > 0 && (
								<>
									<p className="vacancy-page__details-title">
										{t("vacancy.responsibilities")}:
									</p>
									<ul className="vacancy-page-list">
										{vacancy.responsibilities.map((el, i) => {
											return <li key={i}>{el}</li>;
										})}
									</ul>
								</>
							)}
						{vacancy.requirements && vacancy.requirements.length > 0 && (
							<>
								<p className="vacancy-page__details-title">
									{t("vacancy.requirements")}:
								</p>
								<ul className="vacancy-page-list">
									{vacancy.requirements.map((el, i) => {
										return <li key={i}>{el}</li>;
									})}
								</ul>
							</>
						)}
						{vacancy.badges && vacancy.badges.length > 0 && (
							<ul
								style={{
									display: "flex",
									flexWrap: "wrap",
									gap: "5px",
									background: "var(--bg-lighter-clr)",
									padding: "10px",
									borderRadius: "25px",
								}}
							>
								{vacancy.badges.map((el) => {
									return (
										<li
											key={el}
											style={{
												background: "#fff",
												padding: "5px",
												borderRadius: "10px",
											}}
										>
											{el}
										</li>
									);
								})}
							</ul>
						)}
						<a className="vacancy-page__link" href="#contact-us">
							{t("contacts_title")}
						</a>
						<ContactUsForm />
					</div>
				</div>
			</main>
		</>
	);
}
