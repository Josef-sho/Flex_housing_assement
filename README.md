# Flex Living Dashboard & Public Reviews

## Local Setup
1. **Clone & install**
   ```bash
   git clone https://github.com/Josef-sho/Flex_housing_assement.git
   cd Flex_housing_assement
   npm install
   ```

2. **Environment variables**  
   Create `.env.local` at the repo root:
   ```
   GOOGLE_PLACES_KEY=your_google_places_details_key
   ```

3. **Run the dev server**
   ```bash
   npm run dev
   ```
   Visit `http://localhost:3000`:
   - `/dashboard` – manager view (filters, approvals, trends, Google toggle)
   - `/property/[listingId]` – public page (replace `[listingId]` with a real slug such as `1a-soho-loft`)

4. **Linting & formatting**  
   ```bash
   npm run lint
   ```

5. **GitHub remote (if needed)**
   ```bash
   git remote set-url origin https://github.com/Josef-sho/Flex_housing_assement.git
   ```

