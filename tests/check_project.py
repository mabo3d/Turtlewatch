from pathlib import Path
import subprocess, unittest
ROOT = Path(__file__).resolve().parents[1]
class ProjectChecks(unittest.TestCase):
    def test_baseline(self):
        for name in ('Projektanweisung.txt','Turtlewatch_Projektreferenz_V0.2.md'):
            path = 'docs/'+name
            old = subprocess.check_output(['git','show','v0.2:'+path],cwd=ROOT)
            self.assertEqual(old,(ROOT/path).read_bytes())
    def test_documents(self):
        for name in ('Arbeitsstand','Entscheidungen','Fehlerprotokoll','Abnahmekriterien'):
            self.assertGreater((ROOT/'docs'/f'{name}.md').stat().st_size,100)
    def test_acceptance_ids(self):
        import re
        ids = re.findall(r'^\| (T\d+) \|', (ROOT/'docs/Abnahmekriterien.md').read_text(),re.M)
        self.assertEqual(ids,[f'T{i:02}' for i in range(1,21)])
    def test_coverage(self):
        import re
        ids = re.findall(r'^\| (\d+)(?:–(\d+))? \|', (ROOT/'docs/Arbeitsstand.md').read_text(),re.M)
        self.assertEqual({i for a,b in ids for i in range(int(a),int(b or a)+1)},set(range(1,24)))
if __name__ == '__main__': unittest.main(verbosity=2)
