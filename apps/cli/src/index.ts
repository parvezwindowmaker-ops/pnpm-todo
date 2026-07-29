import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

import { TodoManager, type Todo } from "@todo/core";

const todoManager = new TodoManager();

const terminal = createInterface({
  input: stdin,
  output: stdout
});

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

async function addTodo(): Promise<void> {
  const title = await terminal.question("Enter todo title: ");

  try {
    const todo = todoManager.add(title);
    console.log(`Added todo: ${todo.title}\n`);
  } catch (error: unknown) {
    printError(error);
  }
}

function listTodos(): void {
  displayTodos(todoManager.getAll());
}

async function completeTodo(): Promise<void> {
  const answer = await terminal.question("Enter todo ID: ");
  const id = Number(answer);

  if (!Number.isInteger(id)) {
    console.log("Please enter a valid integer ID.\n");
    return;
  }

  try {
    const todo = todoManager.complete(id);
    console.log(`Completed todo: ${todo.title}\n`);
  } catch (error: unknown) {
    printError(error);
  }
}

async function removeTodo(): Promise<void> {
  const answer = await terminal.question("Enter todo ID: ");
  const id = Number(answer);

  if (!Number.isInteger(id)) {
    console.log("Please enter a valid integer ID.\n");
    return;
  }

  try {
    const todo = todoManager.remove(id);
    console.log(`Removed todo: ${todo.title}\n`);
  } catch (error: unknown) {
    printError(error);
  }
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

    const choice = await terminal.question("Select an option: ");

    switch (choice.trim()) {
      case "1":
        await addTodo();
        break;

      case "2":
        listTodos();
        break;

      case "3":
        await completeTodo();
        break;

      case "4":
        await removeTodo();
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