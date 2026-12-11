import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { BASE_URL } from "@/lib/constants";
import { getVacancies } from "@/services/vacancies";

const pages = [
	{
		path: "",
		priority: 1,
		changeFrequency: "monthly",
		lastModified: "2026-12-11",
	},
	{
		path: "prace",
		priority: 0.8,
		changeFrequency: "monthly",
		lastModified: "2026-12-11",
	},
	{
		path: "privacy-policy",
		priority: 0.1,
		changeFrequency: "yearly",
		lastModified: "2026-11-21",
	},
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	const { data } = await getVacancies();
	const vacancies = data ?? [];

	// Helper to generate alternate language objects without trailing slashes
	const getAlternates = (path: string) => {
		const cleanPath = path ? `/${path}` : "";
		return {
			...Object.fromEntries(
				routing.locales.map((locale) => [
					locale,
					`${BASE_URL}/${locale}${cleanPath}`,
				]),
			),
			"x-default": `${BASE_URL}/${routing.defaultLocale}${cleanPath}`,
		};
	};

	const localePages = routing.locales.flatMap((locale) =>
		pages.map((page) => {
			const cleanUrl = `${BASE_URL}/${locale}/${page.path}`.replace(/\/$/, "");
			return {
				url: cleanUrl,
				lastModified: page.lastModified,
				changeFrequency: page.changeFrequency,
				priority: page.priority,
				alternates: {
					languages: getAlternates(page.path),
				},
			};
		}),
	);

	const vacanciesLocalePages = routing.locales.flatMap((locale) =>
		vacancies.map((vacancy) => ({
			url: `${BASE_URL}/${locale}/prace/${vacancy.id}`,
			lastModified: vacancy.updated_at ?? vacancy.created_at,
			changeFrequency: "monthly" as const,
			priority: 0.7,
			alternates: {
				languages: getAlternates(`prace/${vacancy.id}`),
			},
		})),
	);

	return [...localePages, ...vacanciesLocalePages];
}
