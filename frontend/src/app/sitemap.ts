import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { BASE_URL } from "@/lib/constants";
import { getVacancies } from "@/services/vacancies";

function entries(path: string, lastModified?: string): MetadataRoute.Sitemap {
	const languages: Record<string, string> = Object.fromEntries(
		routing.locales.map((l) => [l, `${BASE_URL}/${l}${path}`]),
	);
	languages["x-default"] = `${BASE_URL}/${routing.defaultLocale}${path}`;

	return routing.locales.map((locale) => ({
		url: `${BASE_URL}/${locale}${path}`,
		lastModified,
		alternates: { languages },
	}));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	const { data } = await getVacancies();
	const vacancies = data ?? [];

	const latestUpdate = vacancies
		.map((v) => v.updated_at ?? v.created_at)
		.sort()
		.at(-1);

	return [
		...entries("", latestUpdate),
		...entries("/prace", latestUpdate),
		...entries("/privacy-policy"),
		...vacancies.flatMap((v) =>
			entries(`/prace/${v.id}`, v.updated_at ?? v.created_at),
		),
	];
}
