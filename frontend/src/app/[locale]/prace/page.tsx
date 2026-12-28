import { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import VacanciesClient from "./VacanciesClient";
import { getVacancies } from "@/services/vacancies";
import { BASE_URL } from "@/lib/constants";
import "./Vacancies.scss";

export const revalidate = 86400;

const PAGE = "prace";

export async function generateMetadata({
	params,
}: {
	params: Promise<{ locale: string }>;
}): Promise<Metadata> {
	const { locale } = await params;
	const t = await getTranslations({ locale, namespace: "vacancies.meta" });
	const languages = Object.fromEntries(
		routing.locales.map((l) => [l, `/${l}/${PAGE}`]),
	);

	return {
		title: t("title", { year: String(new Date().getFullYear()) }),
		description: t("description"),
		alternates: {
			canonical: `/${locale}/${PAGE}`,
			languages: {
				...languages,
				"x-default": `/${routing.defaultLocale}/${PAGE}`,
			},
		},
	};
}

type VacanciesProps = {
	params: Promise<{ locale: string }>;
};

export default async function Vacancies({ params }: VacanciesProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations();

	// TODO: LEARN THIS
	const { data, error } = await getVacancies();

	if (error) console.error("Failed to load vacancies:", error.message);
	const vacancies = data ?? [];

	// TODO: LEARN THIS
	const places = [...new Set(vacancies.map((v) => v.place))]
		.filter(Boolean)
		.sort();
	const jobTypes = [...new Set(vacancies.map((v) => v.job_type))]
		.filter(Boolean)
		.sort();
	const keywords = [...new Set(vacancies.flatMap((v) => v.badges))]
		.filter(Boolean)
		.sort();

	// TODO: learn this
	const jsonLd = {
		"@context": "https://schema.org",
		"@type": "ItemList",
		name: t("vacancies_title"),
		url: `${BASE_URL}/${locale}/prace`,
		itemListElement: vacancies.map((vacancy, i) => ({
			"@type": "ListItem",
			position: i + 1,
			url: `${BASE_URL}/${locale}/prace/${vacancy.id}`,
			name: vacancy.title,
		})),
	};

	return (
		<>
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{
					__html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
				}}
			/>
			<main className="main vacancies-page">
				<VacanciesClient
					vacancies={vacancies}
					places={places}
					jobTypes={jobTypes}
					keywords={keywords}
				/>
			</main>
		</>
	);
}
