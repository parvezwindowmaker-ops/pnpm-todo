export interface Todo {
  id: number;
  title: string;
  completed: boolean;
}

export class TodoManager {
  private todos: Todo[] = [];
  private nextId = 1;

  add(title: string): Todo {
    const cleanedTitle = title.trim();

    if (!cleanedTitle) {
      throw new Error("Todo title cannot be empty.");
    }

    const todo: Todo = {
      id: this.nextId,
      title: cleanedTitle,
      completed: false
    };

    this.todos.push(todo);
    this.nextId++;

    return todo;
  }

  getAll(): Todo[] {
    return [...this.todos];
  }

  complete(id: number): Todo {
    const todo = this.todos.find((item) => item.id === id);

    if (!todo) {
      throw new Error(`Todo with ID ${id} was not found.`);
    }

    todo.completed = true;

    return todo;
  }

  remove(id: number): Todo {
    const todoIndex = this.todos.findIndex((item) => item.id === id);

    if (todoIndex === -1) {
      throw new Error(`Todo with ID ${id} was not found.`);
    }

    const [removedTodo] = this.todos.splice(todoIndex, 1);

    if (!removedTodo) {
      throw new Error("Todo could not be removed.");
    }

    return removedTodo;
  }
}