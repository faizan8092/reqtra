// utils/environmentVariables.js

/**
 * Get all environment variables for a specific environment
 */
export function getEnvironmentVariables(environment = 'dev') {
  if (typeof window === 'undefined') return {};
  
  const storageKey = `env_variables_${environment}`;
  const stored = localStorage.getItem(storageKey);
  
  if (!stored) return {};
  
  try {
    const variables = JSON.parse(stored);
    return variables.reduce((acc, variable) => {
      if (variable.name && variable.value) {
        acc[variable.name] = variable.value;
      }
      return acc;
    }, {});
  } catch (error) {
    console.error('Failed to parse environment variables:', error);
    return {};
  }
}

/**
 * Replace all {{variable}} placeholders in a string with actual values
 */
export function replaceVariables(text, environment = 'dev') {
  if (!text || typeof text !== 'string') return text;
  
  const variables = getEnvironmentVariables(environment);
  
  return text.replace(/\{\{(\w+)\}\}/g, (match, variableName) => {
    return variables[variableName] !== undefined ? variables[variableName] : match;
  });
}

/**
 * Replace variables in an object recursively
 */
export function replaceVariablesInObject(obj, environment = 'dev') {
  if (!obj || typeof obj !== 'object') return obj;
  
  const variables = getEnvironmentVariables(environment);
  
  const replaceValue = (value) => {
    if (typeof value === 'string') {
      return value.replace(/\{\{(\w+)\}\}/g, (match, variableName) => {
        return variables[variableName] !== undefined ? variables[variableName] : match;
      });
    } else if (Array.isArray(value)) {
      return value.map(replaceValue);
    } else if (typeof value === 'object' && value !== null) {
      return replaceVariablesInObject(value, environment);
    }
    return value;
  };
  
  const result = {};
  for (const key in obj) {
    result[key] = replaceValue(obj[key]);
  }
  
  return result;
}
