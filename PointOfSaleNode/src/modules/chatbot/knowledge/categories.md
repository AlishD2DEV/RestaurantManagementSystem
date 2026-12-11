# Categories

## What a category is

Every product belongs to exactly one category (drinks, snacks, groceries…). Categories drive the billing screen's category tabs, the product list filters and the dashboard's sales-by-category chart.

## Rules

- A category needs a name, unique per user, at most 100 characters.
- It has a short code (short name) of at most 3 characters, also unique — this is what shows on the billing tabs.
- Categories belong to the user who created them; one user can never see or edit another user's categories.

## Active and inactive categories

Each category has an active flag. Turning a category off does NOT delete or change its products: they simply stop being sellable while the category is off, and come back exactly as they were when it is switched on again. Deactivating a parent never rewrites its children.

## Creating and editing

The Categories page (Alt+2) lists them; Alt+N opens the create form. A category can be renamed, recoded or switched off, and Chotu can propose the same changes — always with a confirm step.

## How Chotu matches categories

When products are pasted in a messy list ("Coke 500ml, groceries"), the assistant matches each line's category name against the shop's existing categories, ignoring case and small spelling differences (Levenshtein distance on normalised names). A confident match files the product under the existing category; otherwise a NEW category is proposed and created together with the products on confirm. Matching is done by deterministic code, not by the model's guess.
