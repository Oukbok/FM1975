## Zeigt ein Trikot nach einer Beschreibung (Dictionary wie in daten/trikots.json).
class_name TrikotAnsicht
extends TextureRect

const SHADER := preload("res://trikots/shader/trikot.gdshader")

var trikot: Dictionary = {}

func _init() -> void:
	expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	material = ShaderMaterial.new()
	material.shader = SHADER

## Übernimmt alle Werte; fehlende Felder bekommen Standardwerte.
func zeige(t: Dictionary) -> void:
	trikot = t.duplicate(true)
	var schnitt: String = t.get("schnitt", "crew")
	var ordner := TrikotDaten.ORDNER + "vorlagen/" + schnitt
	var shade := TrikotDaten.textur(ordner + "_shade.png")
	texture = shade
	var m: ShaderMaterial = material
	m.set_shader_parameter("shade_tex", shade)
	m.set_shader_parameter("mask_tex", TrikotDaten.textur(ordner + "_mask.png"))
	m.set_shader_parameter("mask2_tex", TrikotDaten.textur(ordner + "_mask2.png"))
	var v := TrikotDaten.vorlage(schnitt)
	m.set_shader_parameter("center", v["center"])
	m.set_shader_parameter("body_half", v["body_half"])
	m.set_shader_parameter("top", v["top"])
	m.set_shader_parameter("hem", v["hem"])
	var cr: Array = v["crest"]
	m.set_shader_parameter("crest_rect", Vector4(cr[0], cr[1], cr[2], cr[3]))

	m.set_shader_parameter("c1", Color(t.get("farbe1", "#c8102e")))
	m.set_shader_parameter("c2", Color(t.get("farbe2", "#ffffff")))
	m.set_shader_parameter("c3", Color(t.get("farbe3", "#1b1e24")))
	m.set_shader_parameter("col_collar", Color(t.get("kragen", "#ffffff")))
	m.set_shader_parameter("col_cuff", Color(t.get("buendchen", "#ffffff")))
	m.set_shader_parameter("col_sleeve", Color(t.get("aermel", t.get("farbe1", "#c8102e"))))
	m.set_shader_parameter("sleeve_own", bool(t.get("aermel_eigen", false)))
	m.set_shader_parameter("sleeve_plain", bool(t.get("aermel_uni", false)))
	m.set_shader_parameter("sleeve_swap", bool(t.get("aermel_tausch", false)))

	m.set_shader_parameter("pattern", TrikotDaten.muster_nummer(t.get("muster", "einfarbig")))
	m.set_shader_parameter("p_count", float(t.get("anzahl", 6)))
	m.set_shader_parameter("p_width", float(t.get("breite", 0.5)))
	m.set_shader_parameter("p_angle", float(t.get("winkel", 35)))
	m.set_shader_parameter("p_offset", float(t.get("versatz", 0)))
	m.set_shader_parameter("p_amp", float(t.get("welle", 1)))
	m.set_shader_parameter("p_flip", bool(t.get("spiegeln", false)))

	var wappen: String = t.get("wappen", "")
	var tex: Texture2D = null
	if wappen != "":
		tex = TrikotDaten.textur(TrikotDaten.ORDNER + "wappen/" + wappen + ".png")
	m.set_shader_parameter("has_crest", tex != null)
	m.set_shader_parameter("crest_tex", tex)
