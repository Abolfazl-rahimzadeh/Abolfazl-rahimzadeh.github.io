"use strict";

const githubSection = document.querySelector(".github-section");

if (githubSection) {
	const username = githubSection.dataset.githubUser;
	const projectsContainer = document.getElementById("github-projects");
	const statusElement = document.getElementById("github-status");

	const makeElement = (tagName, className, text) => {
		const element = document.createElement(tagName);
		if (className) element.className = className;
		if (text) element.textContent = text;
		return element;
	};

	const formatDate = (dateValue) => {
		if (!dateValue) return "Date unavailable";
		const date = new Date(dateValue);
		if (Number.isNaN(date.getTime())) return "Date unavailable";
		return new Intl.DateTimeFormat(undefined, {
			year: "numeric",
			month: "short",
			day: "numeric"
		}).format(date);
	};

	const getLatestCommit = async (repo) => {
		const owner = encodeURIComponent(repo.owner.login);
		const name = encodeURIComponent(repo.name);
		const branch = encodeURIComponent(repo.default_branch);
		const url = `https://api.github.com/repos/${owner}/${name}/commits?sha=${branch}&per_page=1`;

		try {
			const response = await fetch(url, {
				headers: { Accept: "application/vnd.github+json" }
			});
			if (!response.ok) return null;
			const commits = await response.json();
			return Array.isArray(commits) ? commits[0] ?? null : null;
		} catch {
			return null;
		}
	};

	const createProjectCard = (repo, commit) => {
		const card = makeElement("a", "github-project-card");
		card.href = repo.html_url;
		card.target = "_blank";
		card.rel = "noopener noreferrer";

		const top = makeElement("div", "github-project-top");
		const icon = makeElement("span", "github-project-icon");
		const githubIcon = makeElement("i", "fa-brands fa-github");
		githubIcon.setAttribute("aria-hidden", "true");
		icon.append(githubIcon);
		top.append(icon);

		if (repo.language) {
			top.append(makeElement("span", "github-language-chip", repo.language));
		}

		const title = makeElement("h3", "github-project-name", repo.name);
		const description = makeElement(
			"p",
			"github-project-description",
			repo.description || "Public repository"
		);

		const commitMessage = commit?.commit?.message?.split("\n")[0];
		const change = makeElement(
			"p",
			"github-commit-message",
			commitMessage || "No recent commit message available."
		);
		if (commitMessage) {
			change.title = commit.commit.message;
		}

		const commitDate = commit?.commit?.author?.date || commit?.commit?.committer?.date;
		const activity = makeElement("div", "github-activity");
		activity.append(makeElement("span", "github-activity-label", commit ? "Latest commit" : "Last updated"));
		activity.append(makeElement("time", "github-activity-date", formatDate(commitDate || repo.pushed_at || repo.updated_at)));

		card.append(top, title, description, change, activity);
		return card;
	};

	const loadGitHubProjects = async () => {
		try {
			const url = `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&direction=desc&per_page=6&type=owner`;
			const response = await fetch(url, {
				headers: { Accept: "application/vnd.github+json" }
			});

			if (!response.ok) {
				throw new Error(`GitHub returned ${response.status}`);
			}

			const repos = await response.json();
			if (!Array.isArray(repos) || repos.length === 0) {
				statusElement.textContent = "No public repositories were found.";
				return;
			}

			const recentRepos = repos.slice(0, 6);
			const commits = await Promise.all(recentRepos.map(getLatestCommit));
			const cards = recentRepos.map((repo, index) => createProjectCard(repo, commits[index]));
			projectsContainer.replaceChildren(...cards);
			statusElement.hidden = true;
		} catch {
			statusElement.textContent = "GitHub activity could not be loaded right now. Use the profile link to see all repositories.";
		}
	};

	loadGitHubProjects();
}

document.querySelector("[data-print-resume]")?.addEventListener("click", () => window.print());
