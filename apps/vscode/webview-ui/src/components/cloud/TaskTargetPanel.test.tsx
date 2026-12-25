import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { TaskTargetPanel } from "./TaskTargetPanel"

const mocks = vi.hoisted(() => ({
	cloudTaskTarget: { target: "cloud" } as {
		target: "local" | "cloud"
		repoUrl?: string
		repositoryId?: number
		branch?: string
		workspaceRepoUrl?: string
	},
	aurocodeUser: undefined as { uid: string } | undefined,
	hostName: undefined as string | undefined,
	connection: undefined as
		| {
				signedIn: boolean
				connected: boolean
				connectUrl: string
				repositories: Array<{ id: number; name: string; fullName: string; url: string; defaultBranch: string }>
				error?: string
		  }
		| undefined,
	getRepositoryBranches: vi.fn(),
	chooseCloudTaskTarget: vi.fn(),
}))

vi.mock("@/context/ExtensionStateContext", () => ({
	useExtensionState: () => ({ cloudTaskTarget: mocks.cloudTaskTarget, hostName: mocks.hostName }),
}))

vi.mock("@/context/AurocodeAuthContext", () => ({
	useAurocodeAuth: () => ({ aurocodeUser: mocks.aurocodeUser }),
	useAurocodeSignIn: () => ({ handleSignIn: vi.fn() }),
}))

vi.mock("@/hooks/useGitHubConnection", () => ({
	useGitHubConnection: () => ({ connection: mocks.connection, loading: false, refresh: vi.fn() }),
}))

vi.mock("@/services/grpc-client", () => ({
	CloudServiceClient: {
		connectGitHub: vi.fn(),
		getRepositoryBranches: mocks.getRepositoryBranches,
		chooseCloudTaskTarget: mocks.chooseCloudTaskTarget,
	},
}))

const aurocodeRepo = { id: 7, name: "aurocode", fullName: "aurocode/aurocode", url: "https://github.com/aurocode/aurocode", defaultBranch: "main" }

describe("TaskTargetPanel", () => {
	afterEach(() => vi.unstubAllGlobals())
	beforeEach(() => {
		vi.clearAllMocks()
		// The branch picker's popover measures its trigger.
		vi.stubGlobal(
			"ResizeObserver",
			class ResizeObserver {
				observe() {}
				unobserve() {}
				disconnect() {}
			},
		)
		mocks.cloudTaskTarget = { target: "cloud" }
		mocks.aurocodeUser = undefined
		mocks.hostName = undefined
		mocks.connection = undefined
		mocks.getRepositoryBranches.mockResolvedValue({ branches: [] })
		mocks.chooseCloudTaskTarget.mockResolvedValue({})
	})

	it("shows sign-in onboarding when Cloud is selected while signed out", async () => {
		render(<TaskTargetPanel />)

		expect(await screen.findByText("Run Aurocode in the cloud")).toBeInTheDocument()
		expect(screen.getByRole("button", { name: /Sign in to Aurocode/i })).toBeInTheDocument()
	})

	it("names the host editor in the onboarding copy", async () => {
		mocks.hostName = "PyCharm Professional"

		render(<TaskTargetPanel />)

		expect(await screen.findByText(/keeps going after you close PyCharm\./)).toBeInTheDocument()
	})

	it("shows repository onboarding when GitHub has no accessible repositories", async () => {
		mocks.aurocodeUser = { uid: "user-1" }
		mocks.connection = { signedIn: true, connected: true, connectUrl: "", repositories: [] }

		render(<TaskTargetPanel />)

		expect(await screen.findByText("Give Aurocode access to a repository")).toBeInTheDocument()
		expect(screen.getByRole("button", { name: /Manage repository access/i })).toBeInTheDocument()
	})

	it("shows the repository and branch the extension resolved and loads that repository's branches", async () => {
		mocks.aurocodeUser = { uid: "user-1" }
		mocks.connection = { signedIn: true, connected: true, connectUrl: "", repositories: [aurocodeRepo] }
		mocks.cloudTaskTarget = { target: "cloud", repositoryId: 7, repoUrl: aurocodeRepo.url, branch: "feature/cloud" }
		mocks.getRepositoryBranches.mockResolvedValue({ branches: ["main", "develop"] })

		render(<TaskTargetPanel />)

		expect(await screen.findByText("aurocode/aurocode")).toBeInTheDocument()
		expect(screen.getByText("feature/cloud")).toBeInTheDocument()
		expect(mocks.getRepositoryBranches).toHaveBeenCalledWith(expect.objectContaining({ repositoryId: 7 }))
		expect(mocks.chooseCloudTaskTarget).not.toHaveBeenCalled()
	})

	it("offers no branches from the previous repository while the new repository's list loads", async () => {
		const otherRepo = {
			id: 9,
			name: "other",
			fullName: "aurocode/other",
			url: "https://github.com/aurocode/other",
			defaultBranch: "main",
		}
		mocks.aurocodeUser = { uid: "user-1" }
		mocks.connection = { signedIn: true, connected: true, connectUrl: "", repositories: [aurocodeRepo, otherRepo] }
		mocks.cloudTaskTarget = { target: "cloud", repositoryId: 7, repoUrl: aurocodeRepo.url, branch: "main" }
		mocks.getRepositoryBranches.mockResolvedValueOnce({ branches: ["main", "develop"] })

		const { rerender } = render(<TaskTargetPanel />)
		await userEvent.click(screen.getByRole("button", { name: "Branch" }))
		expect(await screen.findByRole("button", { name: "develop" })).toBeInTheDocument()
		await userEvent.keyboard("{Escape}")

		mocks.getRepositoryBranches.mockReturnValue(new Promise(() => {}))
		mocks.cloudTaskTarget = { target: "cloud", repositoryId: 9, repoUrl: otherRepo.url, branch: undefined }
		rerender(<TaskTargetPanel />)

		expect(screen.getByRole("button", { name: "Branch" })).toBeDisabled()
		expect(screen.queryByRole("button", { name: "develop" })).not.toBeInTheDocument()
	})

	it("sends Local as one choice and nothing else, even while GitHub is still answering", async () => {
		mocks.aurocodeUser = { uid: "user-1" }
		mocks.connection = { signedIn: true, connected: true, connectUrl: "", repositories: [aurocodeRepo] }
		mocks.cloudTaskTarget = { target: "cloud", repositoryId: 7, repoUrl: aurocodeRepo.url, branch: "main" }
		mocks.getRepositoryBranches.mockReturnValue(new Promise(() => {}))

		render(<TaskTargetPanel />)
		await userEvent.click(screen.getByRole("radio", { name: "Local" }))

		expect(mocks.chooseCloudTaskTarget).toHaveBeenCalledTimes(1)
		expect(mocks.chooseCloudTaskTarget).toHaveBeenCalledWith(expect.objectContaining({ target: "local" }))
	})

	it("hides the previous repository's branches while the new repository loads and ignores a cleared request", async () => {
		mocks.aurocodeUser = { uid: "user-1" }
		mocks.connection = { signedIn: true, connected: true, connectUrl: "", repositories: [aurocodeRepo] }
		mocks.cloudTaskTarget = { target: "cloud", repositoryId: 7, repoUrl: aurocodeRepo.url }
		let resolveBranches!: (value: { branches: string[] }) => void
		mocks.getRepositoryBranches.mockResolvedValueOnce({ branches: ["a-only"] }).mockImplementationOnce(
			() =>
				new Promise((resolve) => {
					resolveBranches = resolve
				}),
		)
		const { rerender } = render(<TaskTargetPanel />)
		await userEvent.click(screen.getByRole("button", { name: "Branch" }))
		expect(await screen.findByRole("button", { name: "a-only" })).toBeInTheDocument()

		mocks.cloudTaskTarget = { target: "cloud", repositoryId: 8 }
		rerender(<TaskTargetPanel />)
		expect(screen.queryByRole("button", { name: "a-only" })).not.toBeInTheDocument()
		mocks.cloudTaskTarget = { target: "cloud" }
		rerender(<TaskTargetPanel />)
		await act(async () => resolveBranches({ branches: ["b-only"] }))
		expect(screen.queryByRole("button", { name: "b-only" })).not.toBeInTheDocument()
		expect(mocks.chooseCloudTaskTarget).not.toHaveBeenCalled()
	})

	it("warns when the workspace's repository is not accessible to the GitHub App", async () => {
		mocks.aurocodeUser = { uid: "user-1" }
		mocks.connection = { signedIn: true, connected: true, connectUrl: "", repositories: [aurocodeRepo] }
		mocks.cloudTaskTarget = {
			target: "cloud",
			repositoryId: 7,
			repoUrl: aurocodeRepo.url,
			workspaceRepoUrl: "https://github.com/other/private",
		}

		render(<TaskTargetPanel />)

		expect(await screen.findByText(/other\/private/)).toBeInTheDocument()
		expect(screen.getByRole("button", { name: "Manage access" })).toBeInTheDocument()
	})
})
