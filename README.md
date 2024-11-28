# WhatTheDuck

**WhatTheDuck** is an AI-powered assistant designed to boost your refactoring experience in VSCode. Not only is it a powerful tool, but it also takes the form of a Rubber Duck: the iconic problem-solving companion every developer needs.

<div align="center">
	<img src="https://github.com/user-attachments/assets/f7d3ab3b-9fa4-46d6-a6a3-b1695d04d1e7">
</div>


## Vision

Have you ever felt the urge to get an answer back from your Rubber Duck after you shower him with all your questions and thoughts? Well, now, thanks to **WhatTheDuck**, you can!

It will lend you the friendly wing you need when your code is in desperate need of refactoring. By preserving functionality and adhering to coding conventions, **WhatTheDuck** promises a revolutionary way of refactoring with AI integration.

Our main goals can be summarized in three simple statements:
 - Improve the overall readibility of the code
 - Save developer's time
 - Avoid future bugs due to bad code written today


##  Development guide

In order to further develop our system, there are some aspects one should take into consideration.

### Prerequisites

- [Docker](https://www.docker.com): it is important to install it, for the purpose of running the backend.

- [TypeScript](https://www.typescriptlang.org): our project uses TypeScript to prevent certain errors. It can be installed globally by running:

    ```bash
    npm install -g typescript
    ```

- [VSCode Extension Host](https://code.visualstudio.com/api/advanced-topics/extension-host) and [VSCode API](https://code.visualstudio.com/api/references/vscode-api): for the development of the plugin.

- API key: Navigate to the *backend* folder and run the following command:

    ```bash
    cp .env.example .env
    ```
    Then, add the API key (that can be generated [here](https://ai.google.dev/gemini-api/docs/api-key)) to the `.env` file.


### Running

After installing Docker, to run the backend, navigate to the project root directory and run the following commands:

```bash
docker compose build
docker compose up
```

This will set up and launch the backend in a containerised environment.

Once Docker is running, you can simulate the current state of development by opening Visual Studio Code and choosing the option "Start Debugging" from the menu (or simply press F5). This will allow you to debug the application directly and see how the system behaves.


### Coding Conventions

We follow some standard coding conventions:

- camelCase for variables and methods
- PascalCase for classes
- Consistent identation (4 spaces)

## How to use

Our plugin is currently available under the Extensions tab of VSCode. Simply search for **WhatTheDuck** and fill free to install it!

Following the installation, you will need to open the file containing the code you wish to refactor. After selecting that portion of code, you can choose one of the refactoring options available and let **WhatTheDuck** do its magic ✨

## How to contribute

First of all, we are delighted by your interest in contributing to **WhatTheDuck**!

You should start by contacting our [Scrum Master](up2021088682@up.pt), so that she can guide you in your new journey.

However, keep in mind that there are some aspects which you may be asked to do:

- Develop new refactoring operations
- Improve already implemented refactoring options
- Expand the refactorings to other programming languages

## Contributions

This project is being developed by:

 * [Team 1](https://github.com/orgs/FEUP-MEIC-DS-2024-25/teams/1meic08t1)
   * [João Fernandes](https://github.com/joaonevesf)
   * [Pedro Madureira](https://github.com/pramadureira) (PO)
   * [Sofia Pinto](https://github.com/SofiaViP) (SM)
   * [Tomás Gaspar](https://github.com/Tomas-Gaspar)
   * [Tomás Palma](https://github.com/tomaspalma)

 * [Team 3](https://github.com/orgs/FEUP-MEIC-DS-2024-25/teams/1meic08t3)
   * [Bernardo Pinto](https://github.com/bernardoup31)
   * [Bruno Machado](https://github.com/brunomac3)
   * [Diogo Viana](https://github.com/DSV8) (PO)
   * [Gonçalo Martins](https://github.com/gcsam11)
   * [João Silva](https://github.com/jpvds1)
   * [Sofia Minnemann](https://github.com/Lauranea) (SM)

 * [Team 4](https://github.com/orgs/FEUP-MEIC-DS-2024-25/teams/1meic08t4)
   * [João Coelho](https://github.com/Jcoelho13) (PO)
   * [João Mota](https://github.com/Joao-Mota)
   * [Pedro Oliveira](https://github.com/PedroOliveira021)
   * [Ricardo Vieira](https://github.com/sxneca44)
   * [Vasco Oliveira](https://github.com/up202108881) (SM)