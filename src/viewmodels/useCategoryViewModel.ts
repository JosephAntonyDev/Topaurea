import { useState, useEffect, useMemo, useCallback } from "react";
import type { Category } from "../domain/models/Category";
import type { ViewMode } from "../domain/models/TopItem";
import { categoryRepository } from "../data/repositories/LocalCategoryRepository";

const normalize = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es");

export function useCategoryViewModel(
  initialCategoryId = "characters",
  favoriteIds: string[] = [],
) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCategoryId, setActiveCategoryId] =
    useState<string>(initialCategoryId);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"rank" | "name" | "work">("rank");
  const [viewMode, setViewMode] = useState<ViewMode>("cards");
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadCategories = useCallback(() => {
    return categoryRepository.getAllCategories().then((data) => {
      setCategories(data);
      setActiveCategoryId((current) =>
        data.some((c) => c.id === current)
          ? current
          : data[0]?.id || "characters",
      );
    }).catch((err: unknown) => {
      setErrorMessage(err instanceof Error && err.message
        ? err.message
        : "Error al cargar las categorías.");
    }).finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const refreshCategories = useCallback(() => {
    setIsLoading(true);
    setErrorMessage(null);
    return loadCategories();
  }, [loadCategories]);

  // Current active category object
  const currentCategory = useMemo(() => {
    return (
      categories.find((c) => c.id === activeCategoryId) || categories[0] || null
    );
  }, [categories, activeCategoryId]);

  // Check if current category is a custom one (deletable)
  const isCurrentCategoryCustom = useMemo(() => {
    if (!currentCategory) return false;
    return !["characters", "videogames", "cinema"].includes(currentCategory.id);
  }, [currentCategory]);

  // Available tags in current category
  const availableTags = useMemo(() => {
    if (!currentCategory) return [];
    return [...new Set(currentCategory.items.map((item) => item.work))];
  }, [currentCategory]);

  // Total favorites count in current category
  const categoryFavoritesCount = useMemo(() => {
    if (!currentCategory) return 0;
    return currentCategory.items.filter((item) => favoriteIds.includes(item.id))
      .length;
  }, [currentCategory, favoriteIds]);

  // Filtered and sorted items
  const displayItems = useMemo(() => {
    if (!currentCategory) return [];

    let items = [...currentCategory.items];

    // Favorites only filter
    if (showFavoritesOnly) {
      items = items.filter((item) => favoriteIds.includes(item.id));
    }

    // Search filter
    if (searchQuery.trim()) {
      const q = normalize(searchQuery).trim();
      items = items.filter(
        (item) =>
          normalize(item.title).includes(q) ||
          normalize(item.work).includes(q) ||
          normalize(item.subtitle).includes(q) ||
          normalize(item.quote).includes(q) ||
          item.badges.some((b) => normalize(b).includes(q)) ||
          normalize(item.whyFavorite).includes(q),
      );
    }

    // Tag filter
    if (selectedTag) {
      items = items.filter(
        (item) =>
          item.badges.includes(selectedTag) ||
          item.personalityTraits.includes(selectedTag) ||
          item.work.toLowerCase().includes(selectedTag.toLowerCase()),
      );
    }

    // Sorting
    if (sortBy === "name") {
      items.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === "work") {
      items.sort((a, b) => a.work.localeCompare(b.work));
    } else {
      // Default: rank (honorary items at the end)
      items.sort((a, b) => {
        if (a.isHonorary && !b.isHonorary) return 1;
        if (!a.isHonorary && b.isHonorary) return -1;
        return a.rank - b.rank;
      });
    }

    return items;
  }, [
    currentCategory,
    showFavoritesOnly,
    favoriteIds,
    searchQuery,
    selectedTag,
    sortBy,
  ]);

  // Top #1 item for spotlight hero
  const top1Item = useMemo(() => {
    if (!currentCategory || currentCategory.items.length === 0) return null;
    return (
      currentCategory.items.find((i) => i.rank === 1 && !i.isHonorary) ||
      currentCategory.items[0]
    );
  }, [currentCategory]);

  const addNewCategory = useCallback(
    async (newCategory: Category) => {
      if (categoryRepository.saveCustomCategory) {
        const saved = await categoryRepository.saveCustomCategory(newCategory);
        if (!saved)
          throw new Error(
            "No hay espacio para guardar esta colección en el navegador. Exporta una copia y libera espacio.",
          );
        await refreshCategories();
        setActiveCategoryId(newCategory.id);
      }
    },
    [refreshCategories],
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      if (categoryRepository.deleteCustomCategory) {
        const deleted = await categoryRepository.deleteCustomCategory(id);
        if (!deleted) throw new Error("No se pudo eliminar la colección.");
        setActiveCategoryId("characters");
        await refreshCategories();
      }
    },
    [refreshCategories],
  );

  return {
    categories,
    currentCategory,
    isCurrentCategoryCustom,
    activeCategoryId,
    setActiveCategoryId,
    searchQuery,
    setSearchQuery,
    selectedTag,
    setSelectedTag,
    sortBy,
    setSortBy,
    viewMode,
    setViewMode,
    showFavoritesOnly,
    setShowFavoritesOnly,
    categoryFavoritesCount,
    isLoading,
    errorMessage,
    displayItems,
    top1Item,
    availableTags,
    addNewCategory,
    deleteCategory,
    refreshCategories,
  };
}
