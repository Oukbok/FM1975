## Rendert ein Trikot unsichtbar in eine Bilddatei (PNG mit Transparenz).
class_name TrikotExport
extends RefCounted

## Gibt das Bild zurück; `knoten` ist irgendein Knoten im Szenenbaum (für SubViewport + Frame-Warten).
static func bild(knoten: Node, t: Dictionary, groesse: int = 512) -> Image:
	var vp := SubViewport.new()
	vp.size = Vector2i(groesse, groesse)
	vp.transparent_bg = true
	vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	var ansicht := TrikotAnsicht.new()
	ansicht.size = Vector2(groesse, groesse)
	vp.add_child(ansicht)
	knoten.add_child(vp)
	ansicht.zeige(t)
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	var img := vp.get_texture().get_image()
	vp.queue_free()
	return img

static func speichern(knoten: Node, t: Dictionary, pfad: String, groesse: int = 512) -> Error:
	var img: Image = await bild(knoten, t, groesse)
	DirAccess.make_dir_recursive_absolute(pfad.get_base_dir())
	return img.save_png(pfad)

static func dateiname(t: Dictionary) -> String:
	var n: String = t.get("name", "trikot")
	return n.to_lower().replace(" ", "_").replace("ä", "ae").replace("ö", "oe").replace("ü", "ue").replace("ß", "ss").replace("-", "_")
