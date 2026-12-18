from pathlib import Path
import hashlib, unittest
ROOT = Path(__file__).resolve().parents[1]
class ProjectChecks(unittest.TestCase):
    def test_baseline(self):
        expected_hashes = {
            'Projektanweisung.txt': '67fbb8e2366ff27907ecdb0619f9c076e27041f5d4fc142b34214d1e5e8184d9',
            'Turtlewatch_Projektreferenz_V0.2.md': '069fef80dc8a10ead726a2528cd3495b0ebfaaf2b4a7dc25f1ae9c3317298fdc',
        }
        for name, expected in expected_hashes.items():
            path = ROOT / 'docs' / name
            digest = hashlib.sha256(path.read_bytes()).hexdigest()
            self.assertEqual(digest, expected)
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
