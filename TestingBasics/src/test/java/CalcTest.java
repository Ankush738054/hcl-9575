import org.hcl.Calc;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

public class CalcTest {
    @Test
    public void SumTest(){
        Calc obj = new Calc();
        int result = obj.sum(10,15);
        assertEquals(25,result);
    }

    @Test
    public void Multiply(){
        Calc obj = new Calc();
        int result = obj.mul(10,20,10);
        assertEquals(2000,result);
    }
}
