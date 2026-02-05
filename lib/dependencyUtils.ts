/**
 * @file /src/utils/dependencyUtils.ts
 * @description Provides utility functions for handling dependencies between variables,
 * primarily through topological sorting.
 */

import type { AppVariable } from '@//types/variables';

/**
 * Performs a topological sort on a list of AppVariables.
 * This function determines a linear ordering of variables such that for every
 * dependency from variable A to variable B, A comes before B in the ordering.
 * It uses Kahn's algorithm.
 *
 * @param variables The array of all AppVariable objects to be sorted.
 * @returns An array of variable IDs in a valid execution order.
 * If a cycle is detected, the returned array will have fewer items
 * than the input array, which the caller can use for error handling.
 */
export function topologicalSort(variables: AppVariable[]): string[] {
  // A map to store which variables depend on a given variable.
  // Key: variable ID, Value: array of IDs of variables that depend on the key.
  const adj = new Map<string, string[]>();

  // A map to store the number of incoming dependencies for each variable.
  // Key: variable ID, Value: count of dependencies.
  const inDegree = new Map<string, number>();

  const allIds = variables.map(v => v.id);

  // 1. Initialize the adjacency list and in-degree map for all variables.
  for (const id of allIds) {
    adj.set(id, []);
    inDegree.set(id, 0);
  }

  // 2. Build the graph.
  // Iterate through each variable to establish its dependencies.
  for (const variable of variables) {
    // A variable can depend on another via `dependsOn` (for actions)
    // or `sourceVariableId` (for formatting). We check both.
    const dependencyId = variable.dependsOn || (variable.type === 'formatted' ? variable.sourceVariableId : null);

    if (dependencyId && allIds.includes(dependencyId)) {
      // Create an edge from the dependency to the current variable.
      // `dependencyId` ---> `variable.id`
      adj.get(dependencyId)!.push(variable.id);

      // Increment the in-degree of the current variable as it has a dependency.
      inDegree.set(variable.id, (inDegree.get(variable.id) || 0) + 1);
    }
  }

  // 3. Initialize the queue with all variables that have no dependencies (in-degree is 0).
  // These are the starting points of our execution flow.
  const queue = allIds.filter(id => inDegree.get(id) === 0);

  const result: string[] = [];

  // 4. Process the queue.
  while (queue.length > 0) {
    const currentId = queue.shift()!;
    result.push(currentId);

    // For each neighbor (i.e., each variable that depends on the current one)...
    const neighbors = adj.get(currentId) || [];
    for (const neighborId of neighbors) {
      // ...decrement its in-degree because we have now "satisfied" one of its dependencies.
      inDegree.set(neighborId, inDegree.get(neighborId)! - 1);

      // If the neighbor now has no other unmet dependencies, add it to the queue.
      if (inDegree.get(neighborId) === 0) {
        queue.push(neighborId);
      }
    }
  }

  // 5. Check for cycles.
  // If the result array doesn't include every variable, it means there was a
  // cycle in the graph, and some variables never made it into the queue.
  if (result.length !== allIds.length) {
    console.error(
      "[dependencyUtils] Cycle detected in variables. Not all variables could be sorted.",
      "Sorted:", result,
      "All IDs:", allIds
    );
    // Returning a partial list allows the processor to still run the non-cyclic parts
    // while also being able to detect that an error occurred.
  }

  return result;
}
