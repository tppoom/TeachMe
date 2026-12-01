"use client";
import { useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";

function TrashIcon() {
	return (
		<svg
			width={13}
			height={13}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={1.8}
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<polyline points="3 6 5 6 21 6" />
			<path d="M19 6l-1 14H6L5 6" />
			<path d="M10 11v6M14 11v6" />
			<path d="M9 6V4h6v2" />
		</svg>
	);
}

export function DeleteCourseButton({ id }: { id: string }) {
	const [confirming, setConfirming] = useState(false);
	const [deleting, setDeleting] = useState(false);
	const router = useRouter();

	async function handleDelete(e: React.MouseEvent) {
		e.preventDefault();
		e.stopPropagation();
		setDeleting(true);
		await fetch(`/api/lessons/${id}`, { method: "DELETE" });
		try {
			const tabs = JSON.parse(
				window.localStorage.getItem("teachme:courseTabs") ?? "[]",
			);
			if (Array.isArray(tabs)) {
				window.localStorage.setItem(
					"teachme:courseTabs",
					JSON.stringify(tabs.filter((tab) => tab?.id !== id)),
				);
				window.dispatchEvent(new Event("teachme:courseTabsChanged"));
			}
		} catch {
			// local tab cleanup is best-effort
		}
		router.refresh();
	}

	function handleCancel(e: React.MouseEvent) {
		e.preventDefault();
		e.stopPropagation();
		setConfirming(false);
	}

	function handleOpen(e: React.MouseEvent) {
		e.preventDefault();
		e.stopPropagation();
		setConfirming(true);
	}

	if (confirming) {
		const titleId = `delete-course-title-${id}`;
		const overlay = (
			<div
				role="dialog"
				aria-modal="true"
				aria-labelledby={titleId}
				className="fixed inset-0 z-[150] flex items-center justify-center px-4"
				style={{
					background: "rgba(10,10,14,0.55)",
					backdropFilter: "blur(6px)",
				}}
				onClick={handleCancel}
			>
				<div
					className="w-full max-w-[340px] rounded-[14px] p-5"
					style={{
						background: "var(--bg-elev)",
						border: "1px solid var(--border)",
						boxShadow: "0 24px 80px rgba(0,0,0,0.25)",
					}}
					onClick={(e) => {
						e.preventDefault();
						e.stopPropagation();
					}}
				>
					<p
						id={titleId}
						className="text-[15px] font-semibold"
						style={{ color: "var(--fg)" }}
					>
						Delete this course?
					</p>
					<p
						className="text-[13px] mt-1 leading-relaxed"
						style={{ color: "var(--fg-3)" }}
					>
						This cannot be undone.
					</p>
					<div className="flex justify-end gap-2 mt-5">
						<button
							onClick={handleCancel}
							className="px-4 py-2 rounded-[8px] text-[13px] font-medium transition-all"
							style={{
								background: "var(--bg-sunken)",
								color: "var(--fg-3)",
								border: "1px solid var(--border)",
							}}
						>
							Cancel
						</button>
						<button
							onClick={handleDelete}
							disabled={deleting}
							className="px-4 py-2 rounded-[8px] text-[13px] font-medium transition-all"
							style={{
								background: "#b23535",
								color: "white",
								border: "1px solid rgba(255,255,255,0.08)",
								opacity: deleting ? 0.7 : 1,
							}}
						>
							{deleting ? "Deleting..." : "Delete"}
						</button>
					</div>
				</div>
			</div>
		);
		return typeof document === "undefined" ? null : createPortal(overlay, document.body);
	}

	return (
		<button
			onClick={handleOpen}
			className="w-7 h-7 flex items-center justify-center rounded-[7px] transition-all duration-150"
			style={{
				background: "var(--bg-sunken)",
				color: "var(--fg-3)",
				border: "1px solid var(--border)",
			}}
			onMouseEnter={(e) => {
				(e.currentTarget as HTMLElement).style.color = "var(--danger)";
				(e.currentTarget as HTMLElement).style.borderColor =
					"var(--danger)";
			}}
			onMouseLeave={(e) => {
				(e.currentTarget as HTMLElement).style.color = "var(--fg-3)";
				(e.currentTarget as HTMLElement).style.borderColor =
					"var(--border)";
			}}
			title="Delete course"
			aria-label="Delete course"
		>
			<TrashIcon />
		</button>
	);
}
