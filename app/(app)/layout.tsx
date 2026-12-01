"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useTheme } from "@/lib/theme";
import { LessonExportProvider } from "@/lib/lesson-export-context";

function Logo() {
	// Matches the Tutor Chat avatar style: --fg plate, --bg ink. The SVG uses
	// currentColor so it inverts cleanly with the theme — dark plate / light
	// mark in light mode, light plate / dark mark in dark mode.
	return (
		<span
			style={{
				width: 28,
				height: 28,
				borderRadius: 9,
				background: "var(--fg)",
				color: "var(--bg)",
				display: "inline-flex",
				alignItems: "center",
				justifyContent: "center",
				flexShrink: 0,
			}}
		>
			<svg width={15} height={15} viewBox="0 0 16 16" fill="none">
				<path
					d="M2 4.5L8 1.5L14 4.5L8 7.5L2 4.5Z"
					fill="currentColor"
					opacity="0.98"
				/>
				<path
					d="M2 8L8 11L14 8"
					stroke="currentColor"
					strokeWidth="1.6"
					strokeLinecap="round"
					strokeLinejoin="round"
					opacity="0.65"
				/>
				<path
					d="M2 11.5L8 14.5L14 11.5"
					stroke="currentColor"
					strokeWidth="1.6"
					strokeLinecap="round"
					strokeLinejoin="round"
					opacity="0.4"
				/>
			</svg>
		</span>
	);
}

function SunIcon() {
	return (
		<svg
			width={15}
			height={15}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={1.8}
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<circle cx="12" cy="12" r="4" />
			<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
		</svg>
	);
}

function MoonIcon() {
	return (
		<svg
			width={15}
			height={15}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={1.8}
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
		</svg>
	);
}

function SettingsIcon() {
	return (
		<svg
			width={15}
			height={15}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={1.8}
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<circle cx="12" cy="12" r="3" />
			<path d="M19.4 15a1.7 1.7 0 00.34 1.88l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.7 1.7 0 00-1.88-.34 1.7 1.7 0 00-1.03 1.56V21a2 2 0 01-4 0v-.09A1.7 1.7 0 008.97 19.35a1.7 1.7 0 00-1.88.34l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.7 1.7 0 004.6 15a1.7 1.7 0 00-1.56-1.03H3a2 2 0 010-4h.09A1.7 1.7 0 004.65 8.97a1.7 1.7 0 00-.34-1.88l-.06-.06A2 2 0 017.08 4.2l.06.06A1.7 1.7 0 009 4.6a1.7 1.7 0 001.03-1.56V3a2 2 0 014 0v.09A1.7 1.7 0 0015.03 4.65a1.7 1.7 0 001.88-.34l.06-.06a2 2 0 012.83 2.83l-.06.06A1.7 1.7 0 0019.4 9c.21.61.78 1.02 1.43 1.02H21a2 2 0 010 4h-.09A1.7 1.7 0 0019.4 15z" />
		</svg>
	);
}

function PlusIcon() {
	return (
		<svg
			width={14}
			height={14}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={2}
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<path d="M12 5v14M5 12h14" />
		</svg>
	);
}

function XIcon() {
	return (
		<svg
			width={12}
			height={12}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={2.2}
			strokeLinecap="round"
		>
			<path d="M18 6L6 18M6 6l12 12" />
		</svg>
	);
}

type CourseTab = { id: string; title: string; openedAt: number; chapter?: number; page?: number };

const COURSE_TABS_KEY = "teachme:courseTabs";
const LEGACY_RECENT_KEY = "teachme:recentCourses";
const COURSE_TABS_EVENT = "teachme:courseTabsChanged";

function isCourseTab(item: unknown): item is CourseTab {
	return (
		!!item &&
		typeof item === "object" &&
		typeof (item as CourseTab).id === "string" &&
		typeof (item as CourseTab).title === "string" &&
		typeof (item as CourseTab).openedAt === "number"
	);
}

function readCourseTabs(): CourseTab[] {
	if (typeof window === "undefined") return [];
	try {
		const storedTabs = window.localStorage.getItem(COURSE_TABS_KEY);
		if (storedTabs !== null) {
			const parsed = JSON.parse(storedTabs);
			return Array.isArray(parsed) ? parsed.filter(isCourseTab) : [];
		}

		const legacy = JSON.parse(
			window.localStorage.getItem(LEGACY_RECENT_KEY) ?? "[]",
		);
		if (!Array.isArray(legacy)) return [];
		return legacy
			.filter(
				(
					item,
				): item is { id: string; title: string; viewedAt: number } =>
					item &&
					typeof item.id === "string" &&
					typeof item.title === "string" &&
					typeof item.viewedAt === "number",
			)
			.sort((a, b) => b.viewedAt - a.viewedAt)
			.slice(0, 6)
			.map((item) => ({
				id: item.id,
				title: item.title,
				openedAt: item.viewedAt,
				chapter: 1,
			}));
	} catch {
		return [];
	}
}

function writeCourseTabs(tabs: CourseTab[]) {
	window.localStorage.setItem(COURSE_TABS_KEY, JSON.stringify(tabs));
	window.dispatchEvent(new Event(COURSE_TABS_EVENT));
}

function AppShell({ children }: { children: React.ReactNode }) {
	const pathname = usePathname();
	const router = useRouter();
	const { theme, toggle } = useTheme();
	const [courseTabs, setCourseTabs] = useState<CourseTab[]>([]);
	const [draggingId, setDraggingId] = useState<string | null>(null);

	useEffect(() => {
		const refresh = () => setCourseTabs(readCourseTabs());
		refresh();
		window.addEventListener("storage", refresh);
		window.addEventListener(COURSE_TABS_EVENT, refresh);
		return () => {
			window.removeEventListener("storage", refresh);
			window.removeEventListener(COURSE_TABS_EVENT, refresh);
		};
	}, []);

	function activeTabId() {
		const match = pathname.match(/^\/course\/([^/]+)/);
		return match?.[1] ?? null;
	}

	function closeTab(id: string) {
		const current = activeTabId();
		const index = courseTabs.findIndex((tab) => tab.id === id);
		const nextTabs = courseTabs.filter((tab) => tab.id !== id);
		setCourseTabs(nextTabs);
		writeCourseTabs(nextTabs);

		if (nextTabs.length === 0) {
			router.push("/dashboard");
		} else if (current === id) {
			const nextTab = nextTabs[index] ?? nextTabs[index - 1] ?? null;
			router.push(`/course/${nextTab.id}?chapter=${nextTab.chapter ?? nextTab.page ?? 1}`);
		}
	}

	function reorderTabs(sourceId: string, targetId: string) {
		if (sourceId === targetId) return;
		const sourceIndex = courseTabs.findIndex((tab) => tab.id === sourceId);
		const targetIndex = courseTabs.findIndex((tab) => tab.id === targetId);
		if (sourceIndex === -1 || targetIndex === -1) return;
		const next = [...courseTabs];
		const [moved] = next.splice(sourceIndex, 1);
		next.splice(targetIndex, 0, moved);
		setCourseTabs(next);
		writeCourseTabs(next);
	}

	return (
		<div className="min-h-screen" style={{ background: "var(--bg)" }}>
			{/* Top nav */}
			<header
				className="sticky top-0 z-50 flex items-center h-14 px-5 border-b"
				style={{
					background:
						"color-mix(in srgb, var(--bg-elev) 88%, transparent)",
					backdropFilter: "blur(20px) saturate(1.8)",
					borderColor: "var(--border)",
				}}
			>
				{/* Brand */}
				<Link
					href="/dashboard"
					className="flex items-center gap-2.5 mr-4 select-none flex-shrink-0"
				>
					<Logo />
					<span
						className="font-semibold text-[15px] tracking-[-0.01em]"
						style={{
							fontFamily: "var(--font-general-sans, system-ui)",
							color: "var(--fg)",
						}}
					>
						TeachMe
					</span>
				</Link>

				{courseTabs.length > 0 ? (
					<div className="hidden md:flex items-center min-w-0 flex-1">
						<div
							className="course-tab-tray flex h-10 w-full min-w-0 items-center rounded-[12px] border p-1"
							style={{
								background: "var(--bg-sunken)",
								borderColor: "var(--border)",
							}}
						>
							<nav
								className="course-tab-strip flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
								style={{ scrollbarWidth: "none" }}
								aria-label="Open course tabs"
							>
								{courseTabs.map((course) => {
									const active = activeTabId() === course.id;
									return (
										<div
											key={course.id}
											draggable
											onDragStart={(e) => {
												setDraggingId(course.id);
												e.dataTransfer.effectAllowed =
													"move";
												e.dataTransfer.setData(
													"text/plain",
													course.id,
												);
											}}
											onDragOver={(e) => {
												e.preventDefault();
												e.dataTransfer.dropEffect =
													"move";
											}}
											onDrop={(e) => {
												e.preventDefault();
												const sourceId =
													e.dataTransfer.getData(
														"text/plain",
													) || draggingId;
												if (sourceId)
													reorderTabs(
														sourceId,
														course.id,
													);
												setDraggingId(null);
											}}
											onDragEnd={() =>
												setDraggingId(null)
											}
											data-active={active}
											className="course-tab flex h-8 min-w-[150px] max-w-[220px] flex-shrink items-center rounded-[8px] border transition-colors duration-150"
											style={{
												color: active
													? "var(--fg)"
													: "var(--fg-3)",
												background: active
													? "var(--bg-elev)"
													: "transparent",
												borderColor: active
													? "var(--border)"
													: "transparent",
												boxShadow: active
													? "0 1px 2px color-mix(in srgb, var(--fg) 8%, transparent)"
													: "none",
												opacity:
													draggingId === course.id
														? 0.55
														: 1,
											}}
										>
											<Link
												href={`/course/${course.id}?chapter=${course.chapter ?? course.page ?? 1}`}
												className="min-w-0 flex-1 truncate pl-3 pr-1 text-[12.5px] font-medium leading-8"
												title={course.title}
											>
												{course.title}
											</Link>
											<button
												type="button"
												onClick={(e) => {
													e.preventDefault();
													e.stopPropagation();
													closeTab(course.id);
												}}
												className="course-tab-close mr-1 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-[6px] transition-colors duration-150"
												style={{
													color: active
														? "var(--fg-3)"
														: "var(--fg-4)",
												}}
												aria-label={`Close ${course.title}`}
												title="Close tab"
											>
												<XIcon />
											</button>
										</div>
									);
								})}
							</nav>

							<Link
								href="/create"
								className="course-tab-new ml-1 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-[8px] border transition-colors duration-150"
								style={{
									color: "var(--fg-3)",
									background: "var(--bg-elev)",
									borderColor: "var(--border)",
								}}
								title="Create a new course"
								aria-label="Create a new course"
							>
								<PlusIcon />
							</Link>
						</div>
					</div>
				) : (
					<div className="flex-1" />
				)}

				{courseTabs.length > 0 && (
					<Link
						href="/create"
						className="md:hidden mr-2 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-[8px]"
						style={{
							color: "var(--fg-3)",
							background: "var(--bg-sunken)",
						}}
						title="Create a new course"
						aria-label="Create a new course"
					>
						<PlusIcon />
					</Link>
				)}

				{/* Theme toggle */}
				<button
					onClick={toggle}
					aria-label="Toggle theme"
					className="w-8 h-8 flex items-center justify-center rounded-lg transition-all duration-200"
					style={{ color: "var(--fg-3)", background: "transparent" }}
					onMouseEnter={(e) => {
						(e.currentTarget as HTMLElement).style.background =
							"var(--bg-sunken)";
						(e.currentTarget as HTMLElement).style.color =
							"var(--fg)";
					}}
					onMouseLeave={(e) => {
						(e.currentTarget as HTMLElement).style.background =
							"transparent";
						(e.currentTarget as HTMLElement).style.color =
							"var(--fg-3)";
					}}
				>
					{theme === "dark" ? <SunIcon /> : <MoonIcon />}
				</button>
				<Link
					href="/settings"
					aria-label="Settings"
					title="Settings"
					className="w-8 h-8 flex items-center justify-center rounded-lg transition-all duration-200"
					style={{ color: "var(--fg-3)", background: "transparent" }}
				>
					<SettingsIcon />
				</Link>
			</header>

			<main>{children}</main>
		</div>
	);
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
	return (
		<LessonExportProvider>
			<AppShell>{children}</AppShell>
		</LessonExportProvider>
	);
}
