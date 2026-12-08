# Regenerar Tokens de Meta (Facebook + Instagram)

Los tokens de acceso a la Graph API han caducado. Sigue estos pasos para regenerarlos:

## 1. Ir a Facebook for Developers

https://developers.facebook.com/apps/1058794563829832/

## 2. Generar nuevo Page Access Token

1. Ve a **Tools > Graph API Explorer**
2. En el dropdown de **User or Page**, selecciona la página **"Hispanos en Suiza"**
3. En **Permissions**, añade:
   - `pages_read_engagement`
   - `pages_manage_posts`
   - `instagram_basic`
   - `instagram_manage_comments`
4. Click **Generate Access Token**
5. Copia el token

## 3. Extender el token (hacerlo de larga duración)

```bash
curl -s "https://graph.facebook.com/v18.0/oauth/access_token?grant_type=fb_exchange_token&client_id=1058794563829832&client_secret=TU_APP_SECRET&fb_exchange_token=TOKEN_CORTO"
```

## 4. Actualizar en Vercel

Ve a https://vercel.com/vicnavrob-coder/hispanos-suiza/settings/environment-variables

Añade/actualiza:
- `META_PAGE_ACCESS_TOKEN` = el token largo generado
- `META_PAGE_ID` = 1264239076783291
- `META_IG_USER_ID` = 17841415256784068

## 5. Redeploy

El cron de sync-social-comments empezará a funcionar automáticamente.

---

**IDs de referencia:**
- App ID: 1058794563829832
- Page ID (Facebook): 1264239076783291
- Instagram User ID: 17841415256784068
- Instagram: @hispanosensuiza
