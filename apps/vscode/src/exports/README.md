# Aurocode API

The Aurocode extension exposes an API that can be used by other extensions. To use this API in your extension:

1. Copy `src/extension-api/aurocode.d.ts` to your extension's source directory.
2. Include `aurocode.d.ts` in your extension's compilation.
3. Get access to the API with the following code:

    ```ts
    const aurocodeExtension = vscode.extensions.getExtension<AurocodeAPI>("saoudrizwan.claude-dev")

    if (!aurocodeExtension?.isActive) {
    	throw new Error("Aurocode extension is not activated")
    }

    const aurocode = aurocodeExtension.exports

    if (aurocode) {
    	// Now you can use the API

    	// Start a new task with an initial message
    	await aurocode.startNewTask("Hello, Aurocode! Let's make a new project...")

    	// Start a new task with an initial message and images
    	await aurocode.startNewTask("Use this design language", ["data:image/webp;base64,..."])

    	// Send a message to the current task
    	await aurocode.sendMessage("Can you fix the @problems?")

    	// Simulate pressing the primary button in the chat interface (e.g. 'Save' or 'Proceed While Running')
    	await aurocode.pressPrimaryButton()

    	// Simulate pressing the secondary button in the chat interface (e.g. 'Reject')
    	await aurocode.pressSecondaryButton()
    } else {
    	console.error("Aurocode API is not available")
    }
    ```

    **Note:** To ensure that the `saoudrizwan.claude-dev` extension is activated before your extension, add it to the `extensionDependencies` in your `package.json`:

    ```json
    "extensionDependencies": [
        "saoudrizwan.claude-dev"
    ]
    ```

For detailed information on the available methods and their usage, refer to the `aurocode.d.ts` file.
