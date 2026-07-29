import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

import { TodoManager, type Todo } from "@todo/core";

const todoManager = new TodoManager();

const terminal = createInterface({
  input: stdin,
  output: stdout
});

// terminal.question() attaches a one-shot "line" listener, so a line arriving
// between two prompts has nothing listening and is discarded. That loses input
// whenever it is not typed strictly one line at a time: pasted text, typing
// ahead of the prompt, or piping a script in. One permanent listener plus a
// queue keeps every line in order.
const pendingLines: string[] = [];
let deliverLine: ((line: string | null) => void) | null = null;
let inputEnded = false;

terminal.on("line", (line: string) => {
  const deliver = deliverLine;

  if (deliver) {
    deliverLine = null;
    deliver(line);
    return;
  }

  pendingLines.push(line);
});

terminal.on("close", () => {
  inputEnded = true;

  const deliver = deliverLine;

  if (deliver) {
    deliverLine = null;
    deliver(null);
  }
});

// Resolves to null once input has ended, so callers can shut down instead of
// waiting on a prompt that can never be answered.
async function ask(prompt: string): Promise<string | null> {
  const queued = pendingLines.shift();

  if (queued !== undefined) {
    stdout.write(`${prompt}${queued}\n`);
    return queued;
  }

  if (inputEnded) {
    return null;
  }

  // setPrompt/prompt rather than stdout.write, so readline knows the prompt
  // width and line editing does not chew into it.
  terminal.setPrompt(prompt);
  terminal.prompt();

  const line = await new Promise<string | null>((resolve) => {
    deliverLine = resolve;
  });

  // A terminal echoes what was typed; a pipe does not. Mirror it there so a
  // scripted run produces a readable transcript.
  if (line !== null && !stdin.isTTY) {
    stdout.write(`${line}\n`);
  }

  return line;
}

function displayMenu(): void {
  console.log(`
========================
      TODO MANAGER
========================
1. Add todo
2. List todos
3. Complete todo
4. Remove todo
5. Exit
`);
}

function displayTodos(todos: Todo[]): void {
  if (todos.length === 0) {
    console.log("\nNo todos found.\n");
    return;
  }

  console.log("\nYour todos:");

  for (const todo of todos) {
    const status = todo.completed ? "✓" : " ";

    console.log(`[${status}] ${todo.id}. ${todo.title}`);
  }

  console.log();
}

// These return false when input ended mid-prompt, which stops the menu loop.
async function addTodo(): Promise<boolean> {
  const title = await ask("Enter todo title: ");

  if (title === null) {
    return false;
  }

  try {
    const todo = todoManager.add(title);
    console.log(`Added todo: ${todo.title}\n`);
  } catch (error: unknown) {
    printError(error);
  }

  return true;
}

function listTodos(): void {
  displayTodos(todoManager.getAll());
}

// Number("") is 0, which would otherwise be treated as a valid ID and reported
// as "not found" rather than as bad input.
function parseId(answer: string): number | null {
  const trimmed = answer.trim();

  if (!trimmed) {
    return null;
  }

  const id = Number(trimmed);

  return Number.isInteger(id) ? id : null;
}

async function completeTodo(): Promise<boolean> {
  const answer = await ask("Enter todo ID: ");

  if (answer === null) {
    return false;
  }

  const id = parseId(answer);

  if (id === null) {
    console.log("Please enter a valid integer ID.\n");
    return true;
  }

  try {
    const todo = todoManager.complete(id);
    console.log(`Completed todo: ${todo.title}\n`);
  } catch (error: unknown) {
    printError(error);
  }

  return true;
}

async function removeTodo(): Promise<boolean> {
  const answer = await ask("Enter todo ID: ");

  if (answer === null) {
    return false;
  }

  const id = parseId(answer);

  if (id === null) {
    console.log("Please enter a valid integer ID.\n");
    return true;
  }

  try {
    const todo = todoManager.remove(id);
    console.log(`Removed todo: ${todo.title}\n`);
  } catch (error: unknown) {
    printError(error);
  }

  return true;
}

function printError(error: unknown): void {
  if (error instanceof Error) {
    console.log(`${error.message}\n`);
    return;
  }

  console.log("An unknown error occurred.\n");
}

async function main(): Promise<void> {
  let running = true;

  while (running) {
    displayMenu();

    const choice = await ask("Select an option: ");

    if (choice === null) {
      break;
    }

    switch (choice.trim()) {
      case "1":
        running = await addTodo();
        break;

      case "2":
        listTodos();
        break;

      case "3":
        running = await completeTodo();
        break;

      case "4":
        running = await removeTodo();
        break;

      case "5":
        running = false;
        break;

      default:
        console.log("Please choose a number from 1 to 5.\n");
    }
  }

  terminal.close();
  console.log("Goodbye!");
}

main().catch((error: unknown) => {
  printError(error);
  terminal.close();
  process.exitCode = 1;
});