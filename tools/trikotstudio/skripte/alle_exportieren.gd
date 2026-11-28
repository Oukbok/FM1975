## Rendert alle Vorlagen aus daten/trikots.json als PNG und beendet sich.
## Zielordner: Befehlszeile `-- --ziel=<ordner>` oder user://trikots/.
## Beispiel: godot --path <projekt> res://trikots/szenen/AlleExportieren.tscn -- --ziel=C:/temp/trikots
extends Node

func _ready() -> void:
	var ziel := "user://trikots/"
	var groesse := 512
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--ziel="):
			ziel = a.substr(7).trim_suffix("/") + "/"
		elif a.begins_with("--groesse="):
			groesse = int(a.substr(10))
	var liste := TrikotDaten.trikots()
	for t in liste:
		var pfad: String = ziel + TrikotExport.dateiname(t) + ".png"
		var err: Error = await TrikotExport.speichern(self, t, pfad, groesse)
		print("%s -> %s (%s)" % [t["name"], pfad, "ok" if err == OK else str(err)])
	get_tree().quit()
