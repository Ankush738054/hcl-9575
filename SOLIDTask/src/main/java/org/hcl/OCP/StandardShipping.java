package org.hcl.OCP;

public class StandardShipping implements ShippingStrategy{
    @Override
    public double calculate(double weight) {
        return weight*20;
    }
}
