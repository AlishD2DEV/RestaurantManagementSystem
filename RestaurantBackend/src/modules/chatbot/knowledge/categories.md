# Categories

## What a category is

Every item belongs to exactly one category (drinks, snacks, groceries…). Categories drive the order / billing item picker's category tabs, the item list filters and the dashboard's sales-by-category chart.

## Rules

- A category needs a name, unique per user, at most 100 characters.
- It has a short code (short name) of at most 3 characters, also unique — this is what shows on the billing tabs.
- Categories belong to the user who created them; one user can never see or edit another user's categories.

## Active and inactive categories

Each category has an active flag. Turning a category off does NOT delete or change its items: they simply stop being sellable while the category is off, and come back exactly as they were when it is switched on again. Deactivating a parent never rewrites its children.

## Creating and editing

The Categories page (Alt+7) lists them; Alt+N opens the create form. A category can be renamed, recoded or switched off, and Sous can propose the same changes — always with a confirm step.

## How Sous matches categories

When items are pasted in a messy list ("Coke 500ml, groceries"), the assistant matches each line's category name against the restaurant's existing categories, ignoring case and small spelling differences (Levenshtein distance on normalised names). A confident match files the item under the existing category; otherwise a NEW category is proposed and created together with the items on confirm. Matching is done by deterministic code, not by the model's guess.
