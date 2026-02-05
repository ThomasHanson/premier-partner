import type { AppVariable } from "@types/variables";

/**
 * Sorts variables based on their 'dependsOnStepId' property using topological sort.
 * This ensures that a variable is always processed after its dependency.
 *
 * @param variables - The array of AppVariable objects.
 * @returns A new array of AppVariable objects in the correct execution order.
 * @throws An error if a circular dependency is detected.
 */
export function sortVariablesByDependency(variables: AppVariable[]): AppVariable[] {
  // Create a map for quick variable lookup by ID
  const variableMap = new Map<string, AppVariable>(
    variables.map((v) => [v.id, v])
  );
  
  // Adjacency list: maps a variable ID to the list of IDs that depend on it
  const adj = new Map<string, string[]>();
  // In-degree map: maps a variable ID to the count of its dependencies
  const inDegree = new Map<string, number>();

  // Initialize graph and in-degrees
  for (const variable of variables) {
    adj.set(variable.id, []);
    inDegree.set(variable.id, 0);
  }

  // Build the graph and calculate in-degrees
  for (const variable of variables) {
    const dependencyId = variable.dependsOnStepId;
    if (dependencyId && variableMap.has(dependencyId)) {
      // If variable depends on dependencyId, add an edge from dependencyId -> variable
      adj.get(dependencyId)!.push(variable.id);
      inDegree.set(variable.id, inDegree.get(variable.id)! + 1);
    }
  }

  // Initialize the queue with all variables that have an in-degree of 0 (no dependencies)
  const queue: string[] = [];
  for (const variable of variables) {
    if (inDegree.get(variable.id) === 0) {
      queue.push(variable.id);
    }
  }

  const sortedList: AppVariable[] = [];
  while (queue.length > 0) {
    const currentId = queue.shift()!;
    sortedList.push(variableMap.get(currentId)!);

    // For each neighbor, reduce their in-degree
    const neighbors = adj.get(currentId) || [];
    for (const neighborId of neighbors) {
      inDegree.set(neighborId, inDegree.get(neighborId)! - 1);
      // If a neighbor's in-degree becomes 0, add it to the queue
      if (inDegree.get(neighborId) === 0) {
        queue.push(neighborId);
      }
    }
  }

  // If the sorted list doesn't include all variables, there is a cycle
  if (sortedList.length !== variables.length) {
    // For better error reporting, you could identify the nodes in the cycle
    throw new Error("Circular dependency detected in variables. Please check your 'dependsOn' fields.");
  }

  return sortedList;
}