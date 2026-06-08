#!/usr/bin/env python3
"""
Konverterar HybridPlattforms Excel-filer till kompatibelt format
"""
import pandas as pd
import sys
from pathlib import Path

def convert_file(input_path, output_path):
    print(f"📖 Läser {input_path.name}...")
    
    try:
        # Läs Excel-fil med pandas (hanterar stora filer bättre)
        df = pd.read_excel(input_path, engine='openpyxl')
        
        print(f"✓ Läste {len(df):,} rader")
        print(f"✓ Kolumner: {len(df.columns)}")
        
        # Kolla att viktiga kolumner finns
        required = ['MfrName', 'catID_Level_4', 'Under produktgrupp', 'Antal']
        missing = [col for col in required if col not in df.columns]
        
        if missing:
            print(f"⚠️  Saknade kolumner: {missing}")
            print(f"   Tillgängliga kolumner:")
            for col in df.columns:
                print(f"     - {col}")
            return False
        
        print(f"✓ Alla nödvändiga kolumner finns")
        
        # Räkna produktgrupper
        if 'Under produktgrupp' in df.columns:
            groups = df['Under produktgrupp'].dropna().unique()
            print(f"✓ Antal unika produktgrupper: {len(groups)}")
            print(f"  Exempel (10 första):")
            for group in sorted(groups)[:10]:
                print(f"    - {group}")
        
        # Spara till nytt format (detta skapar kompatibel fil)
        print(f"\n💾 Sparar till {output_path.name}...")
        df.to_excel(output_path, index=False, engine='openpyxl')
        
        print(f"✅ Fil konverterad och sparad!")
        return True
        
    except Exception as e:
        print(f"❌ Fel: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == '__main__':
    script_dir = Path(__file__).parent
    project_root = script_dir.parent
    
    input_file = project_root / 'data' / 'HybridPlattforms.broken' / 'Sales-2025.xlsx'
    output_dir = project_root / 'data' / 'HybridPlattforms'
    output_file = output_dir / 'Sales-2025.xlsx'
    
    print("🔄 Konverterar HybridPlattforms Excel-fil\n")
    
    if not input_file.exists():
        print(f"❌ Hittar inte input-fil: {input_file}")
        sys.exit(1)
    
    # Skapa output-mapp
    output_dir.mkdir(parents=True, exist_ok=True)
    
    success = convert_file(input_file, output_file)
    
    if success:
        print(f"\n✅ Klar! Fil sparad: {output_file}")
        print(f"   Kör 'npm run convert' för att konvertera till JSON")
    else:
        print(f"\n❌ Konvertering misslyckades")
        sys.exit(1)
