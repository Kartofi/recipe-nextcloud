class RecipeViewer {
  constructor() {
    this.recipe = null;
    this.eventsBound = false;

    this.fields = {
      name: document.getElementById("recipe-viewer-name"),
      description: document.getElementById("recipe-viewer-description"),
      recipeCategory: document.getElementById("recipe-viewer-recipeCategory"),
      keywords: document.getElementById("recipe-viewer-keywords"),
      prepTime: document.getElementById("recipe-viewer-prepTime"),
      cookTime: document.getElementById("recipe-viewer-cookTime"),
      totalTime: document.getElementById("recipe-viewer-totalTime"),
      recipeYield: document.getElementById("recipe-viewer-recipeYield"),
    };

    this.nutritionFields = {
      calories: document.getElementById("recipe-viewer-calories"),
      fatContent: document.getElementById("recipe-viewer-fatContent"),
      carbohydrateContent: document.getElementById(
        "recipe-viewer-carbohydrateContent",
      ),
      proteinContent: document.getElementById("recipe-viewer-proteinContent"),
    };

    this.lists = {
      recipeIngredient: {
        container: document.getElementById("recipe-viewer-ingredients"),
        addInput: document.getElementById("recipe-viewer-ingredient-add-text"),
        addButton: document.getElementById("recipe-viewer-ingredient-add"),
        rows: 2,
      },
      recipeInstructions: {
        container: document.getElementById("recipe-viewer-instructions"),
        addInput: document.getElementById(
          "recipe-viewer-instruction-add-text",
        ),
        addButton: document.getElementById("recipe-viewer-instruction-add"),
        rows: 3,
      },
      tool: {
        container: document.getElementById("recipe-viewer-tools"),
        addInput: document.getElementById("recipe-viewer-tool-add-text"),
        addButton: document.getElementById("recipe-viewer-tool-add"),
        rows: 1,
      },
    };

    this.listLabels = {
      recipeIngredient: "Съставка",
      recipeInstructions: "Стъпка",
      tool: "Принадлежност",
    };

    this.listTemplate = document.getElementById(
      "recipe-viewer-list-template",
    );


    document
      .querySelectorAll("#recipe-viewer-container input, #recipe-viewer-container textarea")
      .forEach((input) => (input.autocomplete = "off"));
  }

  load(recipe_json) {
    this.recipe = recipe_json;
    this.populate();
    this.bindEvents();
    return this.recipe;
  }

  getRecipe() {
    return this.recipe;
  }


  clear() {
    this.recipe = null;

    for (const input of Object.values(this.fields)) {
      input.value = "";
    }
    for (const input of Object.values(this.nutritionFields)) {
      input.value = "";
    }
    for (const list of Object.values(this.lists)) {
      list.container.replaceChildren();
      list.addInput.value = "";
    }
  }

  populate() {
    for (const [key, input] of Object.entries(this.fields)) {
      input.value = this.recipe[key] ?? "";
    }

    const nutrition = this.recipe.nutrition ?? {};
    for (const [key, input] of Object.entries(this.nutritionFields)) {
      input.value = nutrition[key] ?? "";
    }

    for (const key of Object.keys(this.lists)) {
      this.renderList(key);
    }
  }

  bindEvents() {
    if (this.eventsBound) return;
    this.eventsBound = true;

    for (const [key, input] of Object.entries(this.fields)) {
      input.addEventListener("input", () => {
        if (this.recipe == null) return;
        this.recipe[key] =
          key === "recipeYield" ? Number(input.value) : input.value;
      });
    }

    for (const [key, input] of Object.entries(this.nutritionFields)) {
      input.addEventListener("input", () => {
        if (this.recipe == null) return;
        this.getNutrition()[key] = input.value;
      });
    }

    for (const [key, list] of Object.entries(this.lists)) {
      const addItem = () => {
        if (this.recipe == null) return;
        const value = list.addInput.value.trim();
        if (value === "") return;
        this.getList(key).push(value);
        list.addInput.value = "";
        this.renderList(key);
      };

      list.addButton.addEventListener("click", addItem);
      list.addInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          addItem();
        }
      });
    }
  }

  renderList(key) {
    const list = this.recipe?.[key] ?? [];
    const container = this.lists[key].container;
    container.replaceChildren();

    list.forEach((value, index) => {
      const row = this.listTemplate.content.firstElementChild.cloneNode(true);
      const input = row.querySelector(".recipe-viewer-list-input");
      const num_index = row.querySelector(".recipe-viewer-list-index");

      num_index.innerText = index + 1 + ".";
      input.rows = this.lists[key].rows ?? 2;
      input.value = value ?? "";
      input.setAttribute(
        "aria-label",
        `${this.listLabels[key] ?? "Елемент"} ${index + 1}`,
      );

      input.addEventListener("input", () => {
        if (this.recipe == null) return;
        this.getList(key)[index] = input.value;
      });

      const up_button = row.querySelector(".recipe-viewer-list-move-up");
      const down_button = row.querySelector(".recipe-viewer-list-move-down");

      up_button.disabled = index === 0;
      down_button.disabled = index === list.length - 1;

      up_button.addEventListener("click", () =>
        this.moveListItem(key, index, -1),
      );
      down_button.addEventListener("click", () =>
        this.moveListItem(key, index, 1),
      );
      row
        .querySelector(".recipe-viewer-list-delete")
        .addEventListener("click", () => this.deleteListItem(key, index));

      container.appendChild(row);
    });
  }

  moveListItem(key, index, offset) {
    const list = this.getList(key);
    const target = index + offset;
    if (target < 0 || target >= list.length) return;

    [list[index], list[target]] = [list[target], list[index]];
    this.renderList(key);
  }

  deleteListItem(key, index) {
    this.getList(key).splice(index, 1);
    this.renderList(key);
  }

  getList(key) {
    if (!Array.isArray(this.recipe[key])) {
      this.recipe[key] = [];
    }
    return this.recipe[key];
  }

  getNutrition() {
    if (this.recipe.nutrition == null) {
      this.recipe.nutrition = {
        "@type": "NutritionInformation",
        calories: null,
        fatContent: null,
        carbohydrateContent: null,
        proteinContent: null,
      };
    }
    return this.recipe.nutrition;
  }
}

window.RecipeViewer = RecipeViewer;
