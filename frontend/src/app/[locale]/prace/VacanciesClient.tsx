"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import classNames from "classnames";
import Breadcrumbs from "@/components/common/Breadcrumbs/Breadcrumbs";
import Vacancy from "@/components/Vacancy/Vacancy";
import ScrollToTopBtn from "@/components/ScrollToTopBtn/ScrollToTopBtn";
import { VacancyInterface } from "@/interfaces/Vacancy";

type Filters = { place: string; job_type: string; keyword: string };

const PAGE_SIZE = 12;
const EMPTY_FILTERS: Filters = { place: "", job_type: "", keyword: "" };

// keeps the address bar in sync so the filtered list can be shared
const updateUrl = (filters: Filters) => {
	const params = new URLSearchParams();
	if (filters.place) params.set("place", filters.place);
	if (filters.job_type) params.set("job_type", filters.job_type);
	const qs = params.toString();
	window.history.replaceState(
		null,
		"",
		`${window.location.pathname}${qs ? `?${qs}` : ""}`,
	);
};

type VacanciesClientProps = {
	vacancies: VacancyInterface[];
	places: string[];
	jobTypes: string[];
	keywords: string[];
};

export default function VacanciesClient({
	vacancies,
	places,
	jobTypes,
	keywords,
}: VacanciesClientProps) {
	const t = useTranslations();

	// draft = what is selected in the inputs, filters = what is applied to the list
	const [draft, setDraft] = useState<Filters>(EMPTY_FILTERS);
	const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
	const [filterVisible, setFilterVisible] = useState(false);
	const [visibleLength, setVisibleLength] = useState(PAGE_SIZE);
	const [mounted, setMounted] = useState(false);

	// on first load: read the filters from a shared link
	useEffect(() => {
		setMounted(true);

		const params = new URLSearchParams(window.location.search);
		const place = params.get("place") ?? "";
		const job_type = params.get("job_type") ?? "";
		const keyword = params.get("keyword") ?? "";

		const initial = {
			place: places.includes(place) ? place : "",
			job_type: jobTypes.includes(job_type) ? job_type : "",
			keyword: keywords.includes(keyword) ? keyword : "",
		};
		setDraft(initial);
		setFilters(initial);
	}, [places, jobTypes, keywords]);

	const handleDraft = (name: keyof Filters, value: string) => {
		setDraft((prev) => ({ ...prev, [name]: value }));
	};

	const handleSubmit = () => {
		setFilters(draft);
		updateUrl(draft);
		setVisibleLength(PAGE_SIZE);
		setFilterVisible(false);
		window.scrollTo({ top: 0 });
	};

	const handleReset = () => {
		setDraft(EMPTY_FILTERS);
		setFilters(EMPTY_FILTERS);
		updateUrl(EMPTY_FILTERS);
		setVisibleLength(PAGE_SIZE);
		window.scrollTo({ top: 0 });
	};

	const activeFiltersLength = Object.values(filters).filter(Boolean).length;
	const draftLength = Object.values(draft).filter(Boolean).length;
	const hasChanges =
		draft.place !== filters.place ||
		draft.job_type !== filters.job_type ||
		draft.keyword !== filters.keyword;

	const filteredVacancies = useMemo(() => {
		const byDate = (a: VacancyInterface, b: VacancyInterface) =>
			new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();

		const list = vacancies.filter(
			(v) =>
				(!filters.place || v.place === filters.place) &&
				(!filters.job_type || v.job_type === filters.job_type) &&
				(!filters.keyword || v.badges?.includes(filters.keyword)),
		);

		return [
			...list.filter((v) => v.is_active).sort(byDate),
			...list.filter((v) => !v.is_active).sort(byDate),
		];
	}, [vacancies, filters]);

	// a plain function that returns JSX, not a component, so React doesn't remount it
	const renderSelects = (idPrefix: string) => (
		<>
			<div>
				<label htmlFor={`${idPrefix}-place`}>{t("vacancies.workplace")}</label>
				<select
					id={`${idPrefix}-place`}
					className="input"
					value={draft.place}
					onChange={(e) => handleDraft("place", e.target.value)}
				>
					<option value="">{t("vacancies.allCities")}</option>
					{places.map((place) => (
						<option key={place} value={place}>
							{place}
						</option>
					))}
				</select>
			</div>
			<div>
				<label htmlFor={`${idPrefix}-job`}>{t("vacancies.position")}</label>
				<select
					id={`${idPrefix}-job`}
					className="input"
					value={draft.job_type}
					onChange={(e) => handleDraft("job_type", e.target.value)}
				>
					<option value="">{t("vacancies.allPositions")}</option>
					{jobTypes.map((jobType) => (
						<option key={jobType} value={jobType}>
							{jobType}
						</option>
					))}
				</select>
			</div>
			<div>
				<label htmlFor={`${idPrefix}-keyword`}>
					{t("vacancies.conditions")}
				</label>
				<select
					id={`${idPrefix}-keyword`}
					className="input"
					value={draft.keyword}
					onChange={(e) => handleDraft("keyword", e.target.value)}
				>
					<option value="">{t("vacancies.allConditions")}</option>
					{keywords.map((k) => (
						<option key={k} value={k}>
							{k}
						</option>
					))}
				</select>
			</div>
		</>
	);

	const resetDisabled = activeFiltersLength === 0 && draftLength === 0;

	return (
		<>
			{/* mobile filter modal */}
			{mounted &&
				createPortal(
					<>
						<div
							className={classNames("modal-filter", {
								"modal-filter--visible": filterVisible,
							})}
						>
							<div className="lng-select-banner__header">
								<p className="lng-select-banner__title">
									{t("vacancies.filterHeading")}
								</p>
								<button onClick={() => setFilterVisible(false)}>
									{t("close")}
								</button>
							</div>
							<div className="modal-filter-inner">
								{renderSelects("m")}
								<div
									style={{
										display: "flex",
										justifyContent: "space-between",
										gap: 5,
										flexWrap: "wrap",
									}}
								>
									<button
										style={{
											background: "#000",
											color: "#fff",
											height: 50,
											borderRadius: 25,
											padding: "0 12.5px",
											marginTop: 10,
										}}
										onClick={handleReset}
										disabled={resetDisabled}
									>
										{t("vacancies.resetFilters")}{" "}
										{activeFiltersLength > 0 && (
											<span>({activeFiltersLength})</span>
										)}
									</button>
									<button
										style={{
											background: "var(--sec-accent-clr)",
											color: "#000",
											padding: "0 12.5px",
											height: 50,
											borderRadius: 25,
											marginTop: 10,
										}}
										onClick={handleSubmit}
										disabled={!hasChanges}
									>
										{t("vacancies.showResults")}
									</button>
								</div>
							</div>
						</div>
						<div
							onClick={() => setFilterVisible(false)}
							className={classNames("lng-select__curtain", {
								"lng-select__curtain--active": filterVisible,
							})}
						/>
					</>,
					document.body,
				)}

			{/* desktop sidebar filter */}
			<div className="vacancies-filter">
				<div className="vacancies-filter-inner">
					<p className="lng-select-banner__title">
						{t("vacancies.filterHeading")}
					</p>
					{renderSelects("d")}
					<button
						className="vacancies__filter-secondary-btn"
						onClick={handleReset}
						disabled={resetDisabled}
					>
						{t("vacancies.resetFilters")}{" "}
						{activeFiltersLength > 0 && <span>({activeFiltersLength})</span>}
					</button>
					<button
						className="vacancies__filter-primary-btn"
						onClick={handleSubmit}
						disabled={!hasChanges}
					>
						{t("vacancies.showResults")}
					</button>
				</div>
			</div>

			<div style={{ width: "100%" }}>
				<Breadcrumbs links={[{ label: t("vacancies_title") }]} />
				<h1 className="vacancies-page__title">{t("vacancies.heading")}</h1>

				{!filteredVacancies.length ? (
					<p>
						{t("vacancies.unfortunatelyThereAreNoSelectedVacanciesAvailable")}
					</p>
				) : (
					<div className="vacancies-page-container">
						{filteredVacancies.slice(0, visibleLength).map((vacancy, index) => (
							<Vacancy
								key={vacancy.id}
								vacancy={vacancy}
								index={index}
								priorityLength={4}
							/>
						))}
					</div>
				)}

				{filteredVacancies.length > visibleLength && (
					<button
						className="vacancies__btn"
						onClick={() => setVisibleLength((prev) => prev + 8)}
					>
						{t("vacancies.showMore")}
					</button>
				)}

				<button onClick={() => setFilterVisible(true)} className="filter-btn">
					{t("vacancies.filterHeading")}{" "}
					{activeFiltersLength > 0 && <span>({activeFiltersLength})</span>}
				</button>

				<div className="vacancies-scroll-top-top-btn-wrapper">
					<ScrollToTopBtn />
				</div>
			</div>
		</>
	);
}
