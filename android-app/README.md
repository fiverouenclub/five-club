# Android – Five Rouen Club

Application WebView Android autonome, connectée au site existant. Android 6.0+ (WebView système récente conseillée). Pas de permission autre qu'Internet. Les photos passent par le sélecteur de fichiers Android. Le site et les données restent sur GitHub Pages et Supabase.

La compilation GitHub Actions produit un APK installable et un APK non signé pour signature continue avec une clé privée conservée hors du dépôt. Ne jamais publier de clé privée sur GitHub. Les mises à jour du site ne requièrent pas une nouvelle compilation de l'APK. Pour une nouvelle version native, incrémenter versionCode et signer avec la même clé.
