/**
 * The category and every category under it, as strings. The API's product carries only its own category
 * ({ id, name, slug }, no parent), so the tree has to come from the categories list.
 */
export const categoryWithDescendants = (categories = [], categoryId) => {
  const ids = new Set([String(categoryId)]);
  // Repeated until nothing new is found, so the list's order and the tree's depth do not matter.
  let grew = true;
  while (grew) {
    grew = false;
    categories.forEach((category) => {
      if (!ids.has(String(category.id)) && ids.has(String(category.parent_id))) {
        ids.add(String(category.id));
        grew = true;
      }
    });
  }
  return ids;
};
