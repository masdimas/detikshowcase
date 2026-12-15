import tinymce from 'tinymce';

// Required components
import 'tinymce/icons/default/icons.min.js';
import 'tinymce/themes/silver/theme.min.js';
import 'tinymce/models/dom/model.min.js';

// Default skin
import 'tinymce/skins/ui/oxide/skin.js';
import 'tinymce/skins/ui/oxide/content.js';
import 'tinymce/skins/content/default/content.js';

// Plugins
import 'tinymce/plugins/advlist';
import 'tinymce/plugins/link';
import 'tinymce/plugins/lists';

// Expose TinyMCE globally for Alpine.js
window.tinymce = tinymce;

declare global {
  interface Window {
    tinymce: typeof tinymce;
  }
}