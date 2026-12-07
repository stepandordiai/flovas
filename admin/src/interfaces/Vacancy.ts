export interface Vacancy {
	id: string;
	meta_title: string;
	meta_description: string;
	// URL from Supabase Storage
	img: string | null;
	image_alt: string;
	is_active: boolean;
	place: string;
	address: string;
	address_url: string;
	title: string;
	description: string;
	benefits: string[];
	salary: string;
	requirements: string[] | null;
	responsibilities: string[] | null;
	job_type: string;
	updated_at: string;
	hot_vacancy: boolean;
	badges: string[] | null;
}

export interface VacancyForm extends Omit<Vacancy, "img" | "updated_at"> {
	// local file before upload
	img: File | null;
	current_img: string | null;
}
