import { GeminiModel } from '../../model/gemini.js';

const model = new GeminiModel();

export default (app) => {
    app.post('/refactor', async (req, res) => {
        const { code, filters } = req.body;
        let prompt = `In the following code, perform the following tasks. Ensure that the refactoring preserves functionality and adheres to standard naming conventions. Provide only the updated code, without any additional comments, explanations, or formatting.\n`;

        if (filters.includes('renameVariables')) {
            prompt += `Rename all variables to reflect their values.\n`;
        }
        if (filters.includes('renameMethods')) {
            prompt += `Rename all methods to reflect their functionality.\n`;
        }

        prompt += `Here is the code:\n${code}`;

        const aiResponse = await model.process(prompt);

        return res.json({
            "response": aiResponse
        });
    });
}
