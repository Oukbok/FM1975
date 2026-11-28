## Stammdaten des Trikot-Studios: Schnitte, Muster, Vorlagen, Wappen.
class_name TrikotDaten
extends RefCounted

const ORDNER := "res://trikots/"

## Schnitte: Schlüssel = Dateiname der Vorlage, Wert = Anzeigename.
const SCHNITTE := {
	"crew": "Rundhals",
	"vneck": "V-Ausschnitt",
	"polo": "Polokragen",
}

## Muster in derselben Reihenfolge wie die Nummern im Shader.
const MUSTER := [
	["einfarbig", "Einfarbig"],
	["streifen", "Streifen"],
	["mittelstreifen", "Mittelstreifen"],
	["ringel", "Ringel"],
	["wellen", "Wellen"],
	["schaerpe", "Schärpe"],
	["nadelstreifen", "Nadelstreifen"],
	["brustring", "Brustring mit Paspel"],
	["schulterkeile", "Schulterkeile"],
	["tannen", "Tannen (Ton in Ton)"],
	["verlaufsstreifen", "Verlaufsstreifen"],
	["kanten", "Kanten (eckige Grafik)"],
	["zweigeteilt", "Zweigeteilt"],
	["geviertelt", "Geviertelt"],
	["karo", "Karo"],
	["diagonalstreifen", "Diagonalstreifen"],
	["chevron", "Chevron"],
	["kreuz", "Kreuz"],
	["farbverlauf", "Farbverlauf"],
	["rauten", "Rauten"],
	["abstrakt", "Abstrakt (Pinselstriche)"],
]

static var _vorlagen: Dictionary = {}

static func muster_nummer(schluessel: String) -> int:
	for i in MUSTER.size():
		if MUSTER[i][0] == schluessel:
			return i
	return 0

## Lage von Rumpf und Wappen je Schnitt (vorlagen/vorlagen.json).
static func vorlage(schnitt: String) -> Dictionary:
	if _vorlagen.is_empty():
		var f := FileAccess.open(ORDNER + "vorlagen/vorlagen.json", FileAccess.READ)
		_vorlagen = JSON.parse_string(f.get_as_text())
	return _vorlagen.get(schnitt, _vorlagen["crew"])

## Alle Trikot-Vorlagen (Vereine) aus daten/trikots.json.
static func trikots() -> Array:
	var f := FileAccess.open(ORDNER + "daten/trikots.json", FileAccess.READ)
	return JSON.parse_string(f.get_as_text())

## Wappen-Dateien im Ordner wappen/ (ohne Endung).
static func wappen_liste() -> PackedStringArray:
	var out := PackedStringArray()
	var d := DirAccess.open(ORDNER + "wappen")
	if d:
		for n in d.get_files():
			if n.ends_with(".png"):
				out.append(n.get_basename())
	out.sort()
	return out

## Textur laden – auch für Bilder, die (noch) nicht importiert sind.
static func textur(pfad: String) -> Texture2D:
	if ResourceLoader.exists(pfad):
		return load(pfad)
	var img := Image.load_from_file(ProjectSettings.globalize_path(pfad))
	return ImageTexture.create_from_image(img) if img else null
